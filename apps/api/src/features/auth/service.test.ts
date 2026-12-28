import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import type { JoinProfileInput, PasskeyRequest } from '@homequest/domain';
import { createAuthenticator, type Authenticator } from '../../../test/authenticator.ts';
import { connect, db, fetchApi, openHousehold, type Client } from '../../../test/household.ts';
import { toBase64Url } from '../../lib/crypto.ts';
import { households, members, passkeys } from '../../lib/db/schema.ts';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const cabin = {
	name: 'La cabane',
	timezone: 'Europe/Paris',
	myName: 'Alex',
	mascot: 'piou' as const,
	otherNames: ['Sam']
};
const samProfile: JoinProfileInput = { name: 'Samuel', mascot: 'bzou' };

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
});

afterEach(() => {
	vi.useRealTimers();
});

const wait = (ms: number) => vi.setSystemTime(Date.now() + ms);

async function requestRegistration(client: Client, request: PasskeyRequest, device: Authenticator) {
	const response = await client.api.auth.passkey.$post({ json: request });
	const reply = await response.json();
	if (!('kind' in reply) || reply.kind !== 'registration')
		throw new Error(`No registration options: ${JSON.stringify(reply)}`);
	return { ceremony: reply.ceremony, credential: await device.register(reply.options) };
}

async function requestSignIn(device: Authenticator) {
	const reply = await (await connect().api.auth.passkey.$post({ json: { purpose: 'enter' } })).json();
	if (!('kind' in reply) || reply.kind !== 'authentication') throw new Error('No authentication options');
	return { ceremony: reply.ceremony, credential: await device.authenticate(reply.options) };
}

const signIn = async (device: Authenticator) => connect().api.auth.session.$post({ json: await requestSignIn(device) });

async function createCabin() {
	const device = await createAuthenticator();
	const registration = await requestRegistration(connect(), { purpose: 'create', household: cabin }, device);
	const { token } = await (
		await connect().api.auth.households.$post({ json: { ...registration, household: cabin } })
	).json();
	const client = connect(token);
	const { members: people } = await (await client.api.household.$get()).json();
	const sam = people.find((person) => person.name === 'Sam');
	if (!sam) throw new Error('Sam is missing');
	return { client, device, samId: sam.id };
}

const invite = async (client: Client, memberId: string) =>
	(await (await client.api.auth.account.invites.$post({ json: { memberId } })).json()).token;
const readInvite = async (token: string, client = connect()) =>
	(await (await client.api.auth.invites[':token'].$get({ param: { token } })).json()).invite;

async function accept(token: string, device: Authenticator, profile?: JoinProfileInput) {
	const registration = await requestRegistration(connect(), { purpose: 'join', token, profile }, device);
	return connect().api.auth.invites[':token'].accept.$post({ param: { token }, json: { ...registration, profile } });
}

describe('creating a household', () => {
	it('opens it with a passkey and signs the creator in', async () => {
		const { client, device } = await createCabin();

		const view = await (await client.api.household.$get()).json();
		expect(view).toMatchObject({
			household: { name: 'La cabane', pointsBalance: 0 },
			member: { name: 'Alex', mascot: 'piou' },
			isProtected: true
		});
		expect(view.members.map(({ name, hasPasskey }) => [name, hasPasskey])).toEqual([
			['Alex', true],
			['Sam', false]
		]);

		const { token } = await (await signIn(device)).json();
		expect((await (await connect(token).api.household.$get()).json()).member.name).toBe('Alex');
	});
});

describe('signing in', () => {
	it('refuses a passkey made for another website', async () => {
		const phishing = await createAuthenticator('https://homequest.example');
		const registration = await requestRegistration(connect(), { purpose: 'create', household: cabin }, phishing);
		expect((await connect().api.auth.households.$post({ json: { ...registration, household: cabin } })).status).toBe(
			400
		);
	});

	it('refuses a passkey the household never registered', async () => {
		const response = await signIn(await createAuthenticator());
		expect([response.status, await response.json()]).toEqual([
			400,
			{ error: 'Cet accès n’existe plus. Demande un nouveau lien à ton foyer.' }
		]);
	});

	it('refuses a signature made with another key', async () => {
		const { device } = await createCabin();
		const thief = { ...(await createAuthenticator()), id: device.id };
		const { ceremony, credential } = await requestSignIn(thief);
		const forged = { ...credential, id: device.id, rawId: device.id };
		expect((await connect().api.auth.session.$post({ json: { ceremony, credential: forged } })).status).toBe(400);
	});

	it('refuses a request older than five minutes', async () => {
		const { device } = await createCabin();
		const request = await requestSignIn(device);
		wait(5 * 60 * 1000 + 1);
		const response = await connect().api.auth.session.$post({ json: request });
		expect(await response.json()).toEqual({ error: 'La demande a expiré, réessaie.' });
	});

	it('never takes a passkey request for a session', async () => {
		const { ceremony } = await requestSignIn(await createAuthenticator());
		expect((await connect(ceremony).api.household.$get()).status).toBe(401);
	});

	it('ends the session after a year', async () => {
		const { client } = await createCabin();
		wait(365 * DAY_MS + 1);
		expect((await client.api.household.$get()).status).toBe(401);
	});
});

describe('an invite link', () => {
	it('lets the invited member in with the name and mascot they pick', async () => {
		const { client, samId } = await createCabin();
		const token = await invite(client, samId);
		expect(await readInvite(token)).toMatchObject({
			memberName: 'Sam',
			householdName: 'La cabane',
			creatorName: 'Alex',
			isNewDevice: false
		});

		const session = await (await accept(token, await createAuthenticator(), samProfile)).json();

		expect((await (await connect(session.token).api.household.$get()).json()).member).toMatchObject({
			id: samId,
			name: 'Samuel',
			mascot: 'bzou'
		});
	});

	it('works only once', async () => {
		const { client, samId } = await createCabin();
		const token = await invite(client, samId);
		await accept(token, await createAuthenticator(), samProfile);

		expect(await readInvite(token)).toBeNull();
		expect((await connect().api.auth.passkey.$post({ json: { purpose: 'join', token } })).status).toBe(404);
	});

	it('works only once even when two devices finish together', async () => {
		const { client, samId } = await createCabin();
		const token = await invite(client, samId);
		const devices = await Promise.all([createAuthenticator(), createAuthenticator()]);
		const registrations = await Promise.all(
			devices.map((device) => requestRegistration(connect(), { purpose: 'join', token, profile: samProfile }, device))
		);

		const responses = await Promise.all(
			registrations.map((registration) =>
				connect().api.auth.invites[':token'].accept.$post({
					param: { token },
					json: { ...registration, profile: samProfile }
				})
			)
		);

		expect(responses.filter((response) => response.ok)).toHaveLength(1);
		expect(await db.$count(passkeys, eq(passkeys.memberId, samId))).toBe(1);
	});

	it('expires after 7 days for a first entry', async () => {
		const { client, samId } = await createCabin();
		const token = await invite(client, samId);
		const registration = await requestRegistration(
			connect(),
			{ purpose: 'join', token, profile: samProfile },
			await createAuthenticator()
		);
		wait(7 * DAY_MS - 1000);
		expect(await readInvite(token)).not.toBeNull();

		wait(1001);

		expect(await readInvite(token)).toBeNull();
		const response = await connect().api.auth.invites[':token'].accept.$post({
			param: { token },
			json: { ...registration, profile: samProfile }
		});
		expect([response.status, await response.json()]).toEqual([
			404,
			{ error: 'Ce lien ne marche plus. Demandes-en un nouveau.' }
		]);
		expect(await db.$count(passkeys, eq(passkeys.memberId, samId))).toBe(0);
	});

	it('expires after an hour for a new device', async () => {
		const { alex } = await openHousehold();
		const token = await invite(alex.client, alex.id);
		wait(HOUR_MS + 1);
		expect(await readInvite(token)).toBeNull();
	});

	it('is replaced by the next link of the same member', async () => {
		const { client, samId } = await createCabin();
		const first = await invite(client, samId);
		const second = await invite(client, samId);
		expect(await readInvite(first)).toBeNull();
		expect(await readInvite(second)).not.toBeNull();
	});

	it('is refused on a device where someone else is signed in', async () => {
		const { client, samId } = await createCabin();
		const token = await invite(client, samId);
		const registration = await requestRegistration(
			connect(),
			{ purpose: 'join', token, profile: samProfile },
			await createAuthenticator()
		);

		expect(await readInvite(token, client)).toMatchObject({ connectedAs: 'Alex' });
		const response = await client.api.auth.invites[':token'].accept.$post({
			param: { token },
			json: { ...registration, profile: samProfile }
		});
		expect(response.status).toBe(409);
	});

	it('refuses a passkey request made for another purpose', async () => {
		const { client, samId } = await createCabin();
		const token = await invite(client, samId);
		const registration = await requestRegistration(
			connect(),
			{ purpose: 'create', household: cabin },
			await createAuthenticator()
		);

		const response = await connect().api.auth.invites[':token'].accept.$post({
			param: { token },
			json: { ...registration, profile: samProfile }
		});

		expect([response.status, await response.json()]).toEqual([400, { error: 'La demande a expiré, réessaie.' }]);
		expect(await db.$count(passkeys, eq(passkeys.memberId, samId))).toBe(0);
	});

	it('refuses a passkey request made for another member', async () => {
		const { client, samId } = await createCabin();
		const { id: louId } = await (await client.api.household.members.$post({ json: { name: 'Lou' } })).json();
		const [samToken, louToken] = [await invite(client, samId), await invite(client, louId)];
		const registration = await requestRegistration(
			connect(),
			{ purpose: 'join', token: louToken, profile: samProfile },
			await createAuthenticator()
		);

		const response = await connect().api.auth.invites[':token'].accept.$post({
			param: { token: samToken },
			json: { ...registration, profile: samProfile }
		});

		expect([response.status, await response.json()]).toEqual([400, { error: 'Vérification impossible, réessaie.' }]);
		expect(await db.$count(passkeys, eq(passkeys.memberId, samId))).toBe(0);
	});

	it('cannot be created for a member of another household', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		expect((await b.alex.client.api.auth.account.invites.$post({ json: { memberId: a.sam.id } })).status).toBe(404);
	});
});

describe('a device added by link', () => {
	async function addDevice() {
		const { client, samId } = await createCabin();
		const { member } = await (await client.api.household.$get()).json();
		return { trusted: client, memberId: member.id, samId, ...(await linkDevice(client, member.id)) };
	}

	async function linkDevice(client: Client, memberId: string, profile?: JoinProfileInput) {
		const added = await createAuthenticator();
		const session = await (await accept(await invite(client, memberId), added, profile)).json();
		return { added, newClient: connect(session.token) };
	}

	const listDevices = async (client: Client) => (await (await client.api.auth.account.devices.$get()).json()).devices;
	const review = (client: Client, deviceId: string, verdict: 'trust' | 'evict') =>
		client.api.auth.account.devices.review.$post({ json: { deviceId, verdict } });

	it('is reported to trusted devices, which can disconnect it', async () => {
		const { trusted, added, newClient } = await addDevice();
		expect(await listDevices(trusted)).toMatchObject([{ id: added.id, linkedBy: 'Alex' }]);

		expect((await review(trusted, added.id, 'evict')).status).toBe(200);

		expect((await newClient.api.household.$get()).status).toBe(401);
		expect(await listDevices(trusted)).toEqual([]);
	});

	it('can be trusted', async () => {
		const { trusted, added, newClient } = await addDevice();
		await review(trusted, added.id, 'trust');
		expect(await listDevices(trusted)).toEqual([]);
		expect((await newClient.api.household.$get()).status).toBe(200);
	});

	it('is neither shown to another member nor in their hands', async () => {
		const { trusted, added, newClient, samId } = await addDevice();
		const { newClient: sam } = await linkDevice(trusted, samId, samProfile);

		expect(await listDevices(sam)).toEqual([]);
		expect((await review(sam, added.id, 'evict')).status).toBe(409);

		expect((await newClient.api.household.$get()).status).toBe(200);
		expect(await listDevices(trusted)).toMatchObject([{ id: added.id }]);
	});

	it('can review other devices only after 7 days', async () => {
		const { trusted, newClient, memberId } = await addDevice();
		const { added: latest } = await linkDevice(trusted, memberId);

		wait(7 * DAY_MS);
		expect(await listDevices(newClient)).toEqual([]);
		expect((await review(newClient, latest.id, 'evict')).status).toBe(409);

		wait(1);
		expect(await listDevices(newClient)).toMatchObject([{ id: latest.id }]);
		expect((await review(newClient, latest.id, 'evict')).status).toBe(200);
	});

	it('cannot review itself nor register another passkey', async () => {
		const { added, newClient } = await addDevice();
		expect(await listDevices(newClient)).toEqual([]);
		expect((await review(newClient, added.id, 'trust')).status).toBe(409);

		const registration = await requestRegistration(newClient, { purpose: 'protect' }, await createAuthenticator());
		expect((await newClient.api.auth.account.protect.$post({ json: registration })).status).toBe(409);
	});
});

describe('a household from before the passkeys', () => {
	const passphrase = 'pizza du vendredi';

	async function hashPassphrase() {
		const salt = crypto.getRandomValues(new Uint8Array(16));
		const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, [
			'deriveBits'
		]);
		const bits = await crypto.subtle.deriveBits(
			{ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100_000 },
			key,
			256
		);
		return `pbkdf2-sha256$100000$${toBase64Url(salt)}$${toBase64Url(new Uint8Array(bits))}`;
	}

	async function openLegacyHousehold() {
		const id = crypto.randomUUID();
		await db.insert(households).values({
			id,
			name: 'Chez Nous',
			nameKey: `chez nous ${id.slice(0, 8)}`,
			passphraseHash: await hashPassphrase()
		});
		await db.insert(members).values([
			{ id: crypto.randomUUID(), householdId: id, name: 'Alex', color: '#58A57B', createdAt: new Date(1) },
			{ id: crypto.randomUUID(), householdId: id, name: 'Sam', color: '#F28C6B', createdAt: new Date(2) }
		]);
		return { id, householdName: `  CHEZ   nous ${id.slice(0, 8)}` };
	}

	const enter = async (householdName: string, secret = passphrase) =>
		connect().api.auth.session.passphrase.$post({ json: { householdName, passphrase: secret } });

	async function openProfile(visitor: Client, name: string) {
		const profiles = await (await visitor.api.auth.profiles.$get()).json();
		const profile = profiles.members.find((member) => member.name === name);
		if (!profile) return null;
		const { token } = await (await visitor.api.auth.profiles[':id'].$post({ param: { id: profile.id } })).json();
		return connect(token);
	}

	async function protect(client: Client) {
		const registration = await requestRegistration(client, { purpose: 'protect' }, await createAuthenticator());
		return (await (await client.api.auth.account.protect.$post({ json: registration })).json()).token;
	}

	it('refuses a wrong passphrase', async () => {
		const { householdName } = await openLegacyHousehold();
		expect((await enter(householdName, 'mauvais')).status).toBe(400);
	});

	it('asks for a profile, then drops the passphrase once everyone has a passkey', async () => {
		const { id, householdName } = await openLegacyHousehold();
		const visitor = connect((await (await enter(householdName)).json()).token);
		expect((await visitor.api.household.$get()).status).toBe(403);

		const alex = await openProfile(visitor, 'Alex');
		if (!alex) throw new Error('Alex is missing');
		const alexToken = await protect(alex);
		expect((await alex.api.household.$get()).status).toBe(403);
		expect((await connect(alexToken).api.household.$get()).status).toBe(200);
		expect(await openProfile(visitor, 'Alex')).toBeNull();

		const sam = await openProfile(visitor, 'Sam');
		if (!sam) throw new Error('Sam is missing');
		await protect(sam);

		expect((await db.query.households.findFirst({ where: eq(households.id, id) }))?.passphraseHash).toBe('');
		expect((await visitor.api.auth.profiles.$get()).status).toBe(401);
		expect((await enter(householdName)).status).toBe(400);
	});
});

describe('cross-origin calls', () => {
	it('answers the native app and ignores other websites', async () => {
		const preflight = (origin: string) =>
			fetchApi('/api/tasks', {
				method: 'OPTIONS',
				headers: {
					Origin: origin,
					'Access-Control-Request-Method': 'GET',
					'Access-Control-Request-Headers': 'Authorization'
				}
			});

		for (const origin of ['capacitor://localhost', 'https://localhost']) {
			const response = await preflight(origin);
			expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin);
			expect(response.headers.get('Access-Control-Allow-Headers')).toContain('Authorization');
		}
		expect((await preflight('https://evil.example')).headers.get('Access-Control-Allow-Origin')).toBeNull();
	});
});
