import { isRedirect } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { secrets } = vi.hoisted(() => ({ secrets: new Map<string, string>() }));

vi.mock('#lib/native/platform.ts', () => ({ isNative: true, readPlatform: () => 'ios' }));
vi.mock('#lib/native/storage.ts', () => ({
	readSecret: async (key: string) => secrets.get(key) ?? null,
	writeSecret: async (key: string, value: string) => {
		secrets.set(key, value);
	},
	deleteSecret: async (key: string) => {
		secrets.delete(key);
	}
}));

import { signIn, signOut, signUp } from './account.ts';
import { api, load } from './client.ts';
import { forgetToken, readToken, saveToken } from './session.ts';

const server = vi.fn<typeof fetch>();
vi.stubGlobal('fetch', server);

const reply = (body: unknown, init?: ResponseInit) => Response.json(body, init);
const lastInit = () => server.mock.calls.at(-1)?.[1];
const failure = (attempt: Promise<unknown>) =>
	attempt.then(
		() => null,
		(cause: unknown) => cause
	);

beforeEach(async () => {
	server.mockReset();
	secrets.clear();
	await forgetToken();
});

describe('the native bearer session', () => {
	it('keeps the bearer token from sign-up in secure storage', async () => {
		server.mockResolvedValue(
			reply({ token: null, user: { id: 'u1' } }, { headers: { 'set-auth-token': 'bearer-native' } })
		);

		await signUp({ name: 'Alex', email: 'alex@exemple.fr', password: 'mot-de-passe' });

		expect(await readToken()).toBe('bearer-native');
		expect(secrets.get('hq_session')).toBe('bearer-native');
	});

	it('keeps the bearer token from sign-in in secure storage', async () => {
		server.mockResolvedValue(
			reply({ redirect: false, token: null, user: { id: 'u1' } }, { headers: { 'set-auth-token': 'bearer-456' } })
		);

		await signIn({ email: 'alex@exemple.fr', password: 'mot-de-passe' });

		expect(await readToken()).toBe('bearer-456');
		expect(secrets.get('hq_session')).toBe('bearer-456');
	});

	it('sends the bearer token and credentials include on API calls', async () => {
		await saveToken('bearer-native');
		server.mockResolvedValue(reply({ tasks: [] }));

		expect(await load(() => api.tasks.$get())).toEqual({ tasks: [] });

		const init = lastInit();
		expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer bearer-native');
		expect(init?.credentials).toBe('include');
	});

	it('goes to welcome without calling the server when there is no token', async () => {
		const cause = await failure(load(() => api.tasks.$get()));
		expect(isRedirect(cause)).toBe(true);
		expect(cause).toMatchObject({ location: '/welcome' });
		expect(server).not.toHaveBeenCalled();
	});

	it('clears secure storage on sign-out', async () => {
		await saveToken('bearer-native');
		server.mockResolvedValue(reply({ success: true }));

		await signOut();

		expect(await readToken()).toBeNull();
		expect(secrets.has('hq_session')).toBe(false);
	});

	it('forgets the token even when the server is unreachable', async () => {
		await saveToken('bearer-native');
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		await signOut();

		expect(await readToken()).toBeNull();
		expect(secrets.has('hq_session')).toBe(false);
	});

	it('forgets the token on a 401', async () => {
		await saveToken('bearer-native');
		server.mockResolvedValue(reply({ error: 'Reconnecte-toi.' }, { status: 401 }));

		const cause = await failure(load(() => api.tasks.$get()));
		expect(cause).toMatchObject({ location: '/welcome' });
		expect(await readToken()).toBeNull();
		expect(secrets.has('hq_session')).toBe(false);
	});

	it('is read from secure storage once, then kept in memory', async () => {
		await saveToken('bearer-native');
		expect(await readToken()).toBe('bearer-native');
		secrets.set('hq_session', 'changed');
		expect(await readToken()).toBe('bearer-native');
		await forgetToken();
		expect(await readToken()).toBeNull();
	});
});
