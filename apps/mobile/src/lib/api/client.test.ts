import { isHttpError, isRedirect } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, load } from './client.ts';

const stored = new Map<string, string>();
const server = vi.fn<typeof fetch>();
const storage = {
	getItem: vi.fn<(key: string) => string | null>((key) => stored.get(key) ?? null),
	setItem: vi.fn<(key: string, value: string) => void>((key, value) => stored.set(key, value)),
	removeItem: vi.fn<(key: string) => void>((key) => stored.delete(key))
};
const loadTasks = () => load(() => api.tasks.$get());
const failure = (attempt: Promise<unknown>) =>
	attempt.then(
		() => null,
		(cause: unknown) => cause
	);

vi.stubGlobal('fetch', server);
vi.stubGlobal('localStorage', storage);

beforeEach(() => {
	server.mockReset();
	stored.clear();
	storage.getItem.mockClear();
	storage.setItem.mockClear();
	storage.removeItem.mockClear();
});

describe('load on the web', () => {
	it('sends the session cookie with credentials include and no bearer token', async () => {
		server.mockResolvedValue(Response.json({ tasks: [] }));

		expect(await loadTasks()).toEqual({ tasks: [] });

		const init = server.mock.calls[0]?.[1];
		expect(init?.credentials).toBe('include');
		expect(new Headers(init?.headers).get('Authorization')).toBeNull();
	});

	it('never reads or writes an auth token in localStorage', async () => {
		server.mockResolvedValue(Response.json({ tasks: [] }));

		await loadTasks();

		expect(stored.size).toBe(0);
		expect(storage.getItem).not.toHaveBeenCalled();
		expect(storage.setItem).not.toHaveBeenCalled();
		expect(storage.removeItem).not.toHaveBeenCalled();
	});

	it('goes to the welcome screen on a 401', async () => {
		server.mockResolvedValue(Response.json({ error: 'Reconnecte-toi.' }, { status: 401 }));

		const cause = await failure(loadTasks());

		expect(isRedirect(cause)).toBe(true);
		expect(cause).toMatchObject({ location: '/welcome' });
	});

	it('asks for a household on a 403', async () => {
		server.mockResolvedValue(Response.json({ error: 'Crée ou rejoins un foyer.' }, { status: 403 }));

		expect(await failure(loadTasks())).toMatchObject({ location: '/welcome/household' });
	});

	it('says so when the network is down', async () => {
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		const cause = await failure(loadTasks());

		expect(isHttpError(cause, 503)).toBe(true);
		expect(cause).toMatchObject({ body: { message: 'Pas de connexion. Réessaie dans un instant.' } });
	});
});
