import { isHttpError, isRedirect } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { secrets } = vi.hoisted(() => ({ secrets: new Map<string, string>() }));

vi.mock('#lib/native/platform.ts', () => ({ isNative: true }));
vi.mock('#lib/native/storage.ts', () => ({
	readSecret: async (key: string) => secrets.get(key) ?? null,
	writeSecret: async (key: string, value: string) => {
		secrets.set(key, value);
	},
	deleteSecret: async (key: string) => {
		secrets.delete(key);
	}
}));

import { api, hasSession, isServerUp, load } from './client.ts';
import { forgetToken, readToken, saveToken } from './session.ts';

const server = vi.fn<typeof fetch>();
vi.stubGlobal('fetch', server);

const reply = (body: unknown, init?: ResponseInit) => Response.json(body, init);
const lastInit = () => server.mock.calls.at(-1)?.[1];
const loadTasks = () => load(() => api.tasks.$get());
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

describe('load on native', () => {
	it('sends the bearer token and omits cookies', async () => {
		await saveToken('bearer-native');
		server.mockResolvedValue(reply({ tasks: [] }));

		expect(await loadTasks()).toEqual({ tasks: [] });

		const init = lastInit();
		expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer bearer-native');
		expect(init?.credentials).toBe('omit');
	});

	it('goes to welcome without calling the server when there is no token', async () => {
		const cause = await failure(loadTasks());

		expect(isRedirect(cause)).toBe(true);
		expect(cause).toMatchObject({ location: '/welcome' });
		expect(server).not.toHaveBeenCalled();
	});

	it('forgets the token and goes to welcome on a 401', async () => {
		await saveToken('bearer-native');
		server.mockResolvedValue(reply({ error: 'Reconnecte-toi.' }, { status: 401 }));

		const cause = await failure(loadTasks());

		expect(cause).toMatchObject({ location: '/welcome' });
		expect(await readToken()).toBeNull();
		expect(secrets.has('hq_session')).toBe(false);
	});

	it('asks for a household on a 403', async () => {
		await saveToken('bearer-native');
		server.mockResolvedValue(reply({ error: 'Crée ou rejoins un foyer.' }, { status: 403 }));

		expect(await failure(loadTasks())).toMatchObject({ location: '/welcome/household' });
	});

	it('says so when the network is down', async () => {
		await saveToken('bearer-native');
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		const cause = await failure(loadTasks());

		expect(isHttpError(cause, 503)).toBe(true);
	});
});

describe('hasSession on native', () => {
	it('is true when a token is kept, without calling the server', async () => {
		await saveToken('bearer-native');

		expect(await hasSession()).toBe(true);
		expect(server).not.toHaveBeenCalled();
	});

	it('is false when no token is kept', async () => {
		expect(await hasSession()).toBe(false);
		expect(server).not.toHaveBeenCalled();
	});
});

describe('isServerUp on native', () => {
	it('is up when the server answers below 500', async () => {
		await saveToken('bearer-native');
		server.mockResolvedValue(reply({ error: 'Crée ou rejoins un foyer.' }, { status: 403 }));

		expect(await isServerUp()).toBe(true);
	});

	it('is down when the network fails', async () => {
		await saveToken('bearer-native');
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		expect(await isServerUp()).toBe(false);
	});
});
