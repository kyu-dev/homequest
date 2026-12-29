import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import type { JoinProfileInput } from '@homequest/domain';
import { connect, db, openHousehold, signUpUser, type Client } from '../../../test/household.ts';
import { members } from '../../lib/db/schema.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const profile: JoinProfileInput = { name: 'Samuel', mascot: 'bzou' };

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
});

afterEach(() => {
	vi.useRealTimers();
});

const invite = async (client: Client, memberId: string) =>
	(await (await client.api.invites.$post({ json: { memberId } })).json()).token;

const describeInvite = async (token: string, client = connect()) =>
	(await (await client.api.invites[':token'].$get({ param: { token } })).json()).invite;

const accept = (token: string, client: Client, input: { profile?: JoinProfileInput } = {}) =>
	client.api.invites[':token'].accept.$post({ param: { token }, json: input });

async function openUnclaimedMember(client: Client, name = 'Lou') {
	const { id } = await (await client.api.household.members.$post({ json: { name } })).json();
	return id;
}

describe('creating an invite', () => {
	it('describes the member and the household it opens', async () => {
		const { alex } = await openHousehold();
		const memberId = await openUnclaimedMember(alex.client);
		const token = await invite(alex.client, memberId);

		expect(await describeInvite(token)).toMatchObject({
			memberName: 'Lou',
			householdName: 'La cabane',
			creatorName: 'Alex',
			isClaimed: false
		});
	});

	it('refuses a member who already has an account', async () => {
		const { alex, sam } = await openHousehold();
		const response = await alex.client.api.invites.$post({ json: { memberId: sam.id } });
		expect(response.status).toBe(409);
	});

	it('refuses a member of another household', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		const response = await b.alex.client.api.invites.$post({ json: { memberId: a.sam.id } });
		expect(response.status).toBe(404);
	});
});

describe('accepting an invite', () => {
	it('links the signed-in account to the member profile', async () => {
		const { alex } = await openHousehold();
		const memberId = await openUnclaimedMember(alex.client);
		const token = await invite(alex.client, memberId);
		const guest = await signUpUser('Samuel');

		const response = await accept(token, guest.client, { profile });
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ memberId });

		const view = await (await guest.client.api.household.$get()).json();
		expect(view.member).toMatchObject({ id: memberId, name: 'Samuel', mascot: 'bzou' });
		expect(view.household.name).toBe('La cabane');
		expect((await db.query.members.findFirst({ where: eq(members.id, memberId) }))?.userId).toBe(guest.userId);
	});

	it('keeps the member name and mascot when no profile is sent', async () => {
		const { alex } = await openHousehold();
		const memberId = await openUnclaimedMember(alex.client, 'Lou');
		const token = await invite(alex.client, memberId);
		const guest = await signUpUser('Lou');

		expect((await accept(token, guest.client)).status).toBe(200);
		expect((await (await guest.client.api.household.$get()).json()).member.name).toBe('Lou');
	});

	it('spends the link once, even with two requests at the same moment', async () => {
		const { alex } = await openHousehold();
		const memberId = await openUnclaimedMember(alex.client);
		const token = await invite(alex.client, memberId);
		const [first, second] = [await signUpUser('Un'), await signUpUser('Deux')];

		const replies = await Promise.all([
			accept(token, first.client, { profile }),
			accept(token, second.client, { profile })
		]);
		expect(replies.map((response) => response.status).sort()).toEqual([200, 409]);
		expect(await describeInvite(token)).toBeNull();
	});

	it('keeps the other link when the same account accepts two invites at once', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		const memberA = await openUnclaimedMember(a.alex.client);
		const memberB = await openUnclaimedMember(b.alex.client);
		const tokenA = await invite(a.alex.client, memberA);
		const tokenB = await invite(b.alex.client, memberB);
		const guest = await signUpUser('Samuel');

		const replies = await Promise.all([
			accept(tokenA, guest.client, { profile }),
			accept(tokenB, guest.client, { profile })
		]);
		expect(replies.map((response) => response.status).sort()).toEqual([200, 409]);

		const loserToken = replies[0].status === 200 ? tokenB : tokenA;
		const loserMember = replies[0].status === 200 ? memberB : memberA;
		expect(await describeInvite(loserToken)).not.toBeNull();
		expect((await db.query.members.findFirst({ where: eq(members.id, loserMember) }))?.userId).toBeNull();
		expect(await db.$count(members, eq(members.userId, guest.userId))).toBe(1);
	});

	it('refuses an account that already belongs to a household', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		const memberId = await openUnclaimedMember(a.alex.client);
		const token = await invite(a.alex.client, memberId);

		const response = await accept(token, b.alex.client, { profile });
		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({ error: 'Tu es déjà dans un foyer.' });
	});

	it('refuses a link that expired', async () => {
		const { alex } = await openHousehold();
		const memberId = await openUnclaimedMember(alex.client);
		const token = await invite(alex.client, memberId);
		const guest = await signUpUser('Samuel');

		vi.setSystemTime(Date.now() + 7 * DAY_MS + 1);
		expect((await accept(token, guest.client, { profile })).status).toBe(404);
		expect(await describeInvite(token)).toBeNull();
	});

	it('refuses an unknown link and needs a session', async () => {
		expect((await accept('unknown', connect(), { profile })).status).toBe(401);
		const guest = await signUpUser('Samuel');
		expect((await accept('unknown', guest.client, { profile })).status).toBe(404);
	});
});
