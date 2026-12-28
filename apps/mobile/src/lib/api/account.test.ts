import { beforeEach, describe, expect, it, vi } from 'vitest';
import { acceptInvite, createHousehold, homeAfterAuth, signIn, signOut, signUp } from './account.ts';
import { ApiError } from './client.ts';
import { readToken } from './session.ts';

const stored = new Map<string, string>();
const server = vi.fn<typeof fetch>();
const storage = {
	getItem: vi.fn<(key: string) => string | null>((key) => stored.get(key) ?? null),
	setItem: vi.fn<(key: string, value: string) => void>((key, value) => stored.set(key, value)),
	removeItem: vi.fn<(key: string) => void>((key) => stored.delete(key))
};

vi.stubGlobal('fetch', server);
vi.stubGlobal('localStorage', storage);

const reply = (body: unknown, init?: ResponseInit) => Response.json(body, init);
const lastInit = () => server.mock.calls.at(-1)?.[1];
const lastUrl = () => String(server.mock.calls.at(-1)?.[0]);
const sessionCookie = { headers: { 'set-cookie': 'better-auth.session_token=abc; Path=/; HttpOnly; SameSite=Lax' } };

beforeEach(() => {
	server.mockReset();
	stored.clear();
	storage.getItem.mockClear();
	storage.setItem.mockClear();
	storage.removeItem.mockClear();
});

describe('signing up on the web', () => {
	it('relies on the cookie and persists no token in localStorage', async () => {
		server.mockResolvedValue(reply({ token: null, user: { id: 'u1' } }, sessionCookie));

		await signUp({ name: 'Alex', email: 'alex@exemple.fr', password: 'mot-de-passe' });

		expect(await readToken()).toBeNull();
		expect(stored.size).toBe(0);
		expect(storage.setItem).not.toHaveBeenCalled();
		expect(lastUrl()).toContain('/api/auth/sign-up/email');
		expect(lastInit()?.credentials).toBe('include');
		expect(new Headers(lastInit()?.headers).get('Authorization')).toBeNull();
	});

	it('surfaces the French error on a duplicate email', async () => {
		server.mockResolvedValue(reply({ error: 'Un compte existe déjà avec cet e-mail.' }, { status: 422 }));

		const cause = await signUp({ name: 'Alex', email: 'alex@exemple.fr', password: 'mot-de-passe' }).catch(
			(e: unknown) => e
		);

		expect(cause).toBeInstanceOf(ApiError);
		expect(cause).toMatchObject({ status: 422, message: 'Un compte existe déjà avec cet e-mail.' });
		expect(await readToken()).toBeNull();
	});
});

describe('signing in on the web', () => {
	it('relies on the cookie and persists no token', async () => {
		server.mockResolvedValue(reply({ redirect: false, token: null, user: { id: 'u1' } }, sessionCookie));

		await signIn({ email: 'alex@exemple.fr', password: 'mot-de-passe' });

		expect(await readToken()).toBeNull();
		expect(stored.size).toBe(0);
		expect(lastUrl()).toContain('/api/auth/sign-in/email');
		expect(lastInit()?.credentials).toBe('include');
	});

	it('refuses a wrong password', async () => {
		server.mockResolvedValue(reply({ error: 'E-mail ou mot de passe incorrect.' }, { status: 401 }));

		const cause = await signIn({ email: 'alex@exemple.fr', password: 'mauvais' }).catch((e: unknown) => e);

		expect(cause).toMatchObject({ status: 401, message: 'E-mail ou mot de passe incorrect.' });
		expect(await readToken()).toBeNull();
	});
});

describe('signing out on the web', () => {
	it('revokes the session cookie on the server', async () => {
		server.mockResolvedValue(reply({ success: true }));

		await signOut();

		expect(lastUrl()).toContain('/api/auth/sign-out');
		expect(lastInit()?.credentials).toBe('include');
		expect(await readToken()).toBeNull();
	});

	it('surfaces the error when the server is unreachable, without pretending to be logged out', async () => {
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		const cause = await signOut().catch((e: unknown) => e);

		expect(cause).toBeInstanceOf(ApiError);
		expect(cause).toMatchObject({ status: 503 });
	});

	it('surfaces a server error on sign-out', async () => {
		server.mockResolvedValue(reply({ error: 'Ça a coincé de notre côté. Réessaie dans un instant.' }, { status: 500 }));

		const cause = await signOut().catch((e: unknown) => e);

		expect(cause).toMatchObject({ status: 500 });
	});
});

describe('the household after auth', () => {
	it('goes home when a household exists', async () => {
		server.mockResolvedValue(reply({ household: { name: 'La cabane' } }));
		expect(await homeAfterAuth()).toBe('/');
	});

	it('goes to the household setup on a 403', async () => {
		server.mockResolvedValue(reply({ error: 'Crée ou rejoins un foyer.' }, { status: 403 }));
		expect(await homeAfterAuth()).toBe('/welcome/household');
	});

	it('goes back to welcome on a 401', async () => {
		server.mockResolvedValue(reply({ error: 'Reconnecte-toi.' }, { status: 401 }));
		expect(await homeAfterAuth()).toBe('/welcome');
	});
});

describe('creating a household and joining', () => {
	it('keeps the cookie session when an invite fails after sign-up', async () => {
		server.mockResolvedValueOnce(reply({ token: null, user: { id: 'u1' } }, sessionCookie));
		await signUp({ name: 'Alex', email: 'alex@exemple.fr', password: 'mot-de-passe' });

		server.mockResolvedValueOnce(reply({ error: 'Ce lien vient de servir. Demandes-en un nouveau.' }, { status: 409 }));
		const cause = await acceptInvite('tok-123', { profile: { name: 'Alex', mascot: 'piou' } }).catch((e: unknown) => e);

		expect(cause).toMatchObject({ status: 409 });
		expect(stored.size).toBe(0);
		expect(await readToken()).toBeNull();
	});

	it('posts the household form', async () => {
		server.mockResolvedValue(reply({ id: 'h1' }, { status: 201 }));

		await createHousehold({ name: 'La cabane', timezone: 'Europe/Paris', mascot: 'piou', otherNames: ['Sam'] });

		expect(lastUrl()).toContain('/api/household');
		expect(lastInit()?.method).toBe('POST');
		expect(lastInit()?.credentials).toBe('include');
		expect(JSON.parse(String(lastInit()?.body))).toMatchObject({ name: 'La cabane', mascot: 'piou' });
	});

	it('accepts an invite with a profile', async () => {
		server.mockResolvedValue(reply({ householdId: 'h1', memberId: 'm1' }));

		await acceptInvite('tok-123', { profile: { name: 'Samuel', mascot: 'bzou' } });

		expect(lastUrl()).toContain('/api/invites/tok-123/accept');
		expect(JSON.parse(String(lastInit()?.body))).toEqual({ profile: { name: 'Samuel', mascot: 'bzou' } });
	});
});
