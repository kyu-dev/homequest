import { beforeEach, describe, expect, it, vi } from 'vitest';
import { acceptInvite, createHousehold, homeAfterAuth, signIn, signOut, signUp } from './account.ts';
import { ApiError } from './client.ts';
import { forgetToken, readToken, saveToken } from './session.ts';

const stored = new Map<string, string>();
const server = vi.fn<typeof fetch>();

vi.stubGlobal('fetch', server);
vi.stubGlobal('localStorage', {
	getItem: (key: string) => stored.get(key) ?? null,
	setItem: (key: string, value: string) => stored.set(key, value),
	removeItem: (key: string) => stored.delete(key)
});

const reply = (body: unknown, init?: ResponseInit) => Response.json(body, init);
const lastInit = () => server.mock.calls.at(-1)?.[1];
const lastUrl = () => String(server.mock.calls.at(-1)?.[0]);

beforeEach(async () => {
	server.mockReset();
	stored.clear();
	await forgetToken();
});

describe('signing up', () => {
	it('keeps the bearer token returned in the set-auth-token header', async () => {
		server.mockResolvedValue(
			reply({ token: null, user: { id: 'u1' } }, { headers: { 'set-auth-token': 'bearer-123' } })
		);

		await signUp({ name: 'Alex', email: 'alex@exemple.fr', password: 'mot-de-passe' });

		expect(await readToken()).toBe('bearer-123');
		expect(lastUrl()).toContain('/api/auth/sign-up/email');
		expect(lastInit()?.method).toBe('POST');
	});

	it('surfaces the French error and keeps no token on a duplicate email', async () => {
		server.mockResolvedValue(reply({ error: 'Un compte existe déjà avec cet e-mail.' }, { status: 422 }));

		const cause = await signUp({ name: 'Alex', email: 'alex@exemple.fr', password: 'mot-de-passe' }).catch(
			(e: unknown) => e
		);

		expect(cause).toBeInstanceOf(ApiError);
		expect(cause).toMatchObject({ status: 422, message: 'Un compte existe déjà avec cet e-mail.' });
		expect(await readToken()).toBeNull();
	});
});

describe('signing in', () => {
	it('keeps the bearer token', async () => {
		server.mockResolvedValue(
			reply({ redirect: false, token: null, user: { id: 'u1' } }, { headers: { 'set-auth-token': 'bearer-456' } })
		);

		await signIn({ email: 'alex@exemple.fr', password: 'mot-de-passe' });

		expect(await readToken()).toBe('bearer-456');
		expect(lastUrl()).toContain('/api/auth/sign-in/email');
	});

	it('refuses a wrong password without saving a token', async () => {
		server.mockResolvedValue(reply({ error: 'E-mail ou mot de passe incorrect.' }, { status: 401 }));

		const cause = await signIn({ email: 'alex@exemple.fr', password: 'mauvais' }).catch((e: unknown) => e);

		expect(cause).toMatchObject({ status: 401, message: 'E-mail ou mot de passe incorrect.' });
		expect(await readToken()).toBeNull();
	});
});

describe('signing out', () => {
	it('revokes on the server and forgets the token', async () => {
		await saveToken('bearer-123');
		server.mockResolvedValue(reply({ success: true }));

		await signOut();

		expect(lastUrl()).toContain('/api/auth/sign-out');
		expect(await readToken()).toBeNull();
	});

	it('forgets the token even when the server is unreachable', async () => {
		await saveToken('bearer-123');
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		await signOut();

		expect(await readToken()).toBeNull();
	});
});

describe('the household after auth', () => {
	it('goes home when a household exists', async () => {
		await saveToken('bearer-123');
		server.mockResolvedValue(reply({ household: { name: 'La cabane' } }));
		expect(await homeAfterAuth()).toBe('/');
	});

	it('goes to the household setup on a 403', async () => {
		await saveToken('bearer-123');
		server.mockResolvedValue(reply({ error: 'Crée ou rejoins un foyer.' }, { status: 403 }));
		expect(await homeAfterAuth()).toBe('/welcome/household');
	});

	it('goes back to welcome on a 401', async () => {
		await saveToken('bearer-123');
		server.mockResolvedValue(reply({ error: 'Reconnecte-toi.' }, { status: 401 }));
		expect(await homeAfterAuth()).toBe('/welcome');
	});
});

describe('creating a household and joining', () => {
	it('keeps the session when an invite fails after sign-up, so the join can be retried', async () => {
		server.mockResolvedValueOnce(
			reply({ token: null, user: { id: 'u1' } }, { headers: { 'set-auth-token': 'bearer-123' } })
		);
		await signUp({ name: 'Alex', email: 'alex@exemple.fr', password: 'mot-de-passe' });
		expect(await readToken()).toBe('bearer-123');

		server.mockResolvedValueOnce(reply({ error: 'Ce lien vient de servir. Demandes-en un nouveau.' }, { status: 409 }));
		const cause = await acceptInvite('tok-123', { profile: { name: 'Alex', mascot: 'piou' } }).catch((e: unknown) => e);

		expect(cause).toMatchObject({ status: 409 });
		expect(await readToken()).toBe('bearer-123');
	});
	it('posts the household form', async () => {
		await saveToken('bearer-123');
		server.mockResolvedValue(reply({ id: 'h1' }, { status: 201 }));

		await createHousehold({ name: 'La cabane', timezone: 'Europe/Paris', mascot: 'piou', otherNames: ['Sam'] });

		expect(lastUrl()).toContain('/api/household');
		expect(lastInit()?.method).toBe('POST');
		expect(JSON.parse(String(lastInit()?.body))).toMatchObject({ name: 'La cabane', mascot: 'piou' });
	});

	it('accepts an invite with a profile', async () => {
		await saveToken('bearer-123');
		server.mockResolvedValue(reply({ householdId: 'h1', memberId: 'm1' }));

		await acceptInvite('tok-123', { profile: { name: 'Samuel', mascot: 'bzou' } });

		expect(lastUrl()).toContain('/api/invites/tok-123/accept');
		expect(JSON.parse(String(lastInit()?.body))).toEqual({ profile: { name: 'Samuel', mascot: 'bzou' } });
	});
});
