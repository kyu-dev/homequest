import { isHttpError, isRedirect } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SERVER_FAILURE_MESSAGE } from '#lib/errors.ts';
import { api, hasSession, isServerUp, load, send, webOrigin } from './client.ts';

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
vi.stubGlobal('location', { origin: 'http://localhost:5173' });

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

	it('surfaces the status and the explained message of a server error', async () => {
		server.mockResolvedValue(Response.json({ error: 'Cette tâche est introuvable.' }, { status: 404 }));

		const cause = await failure(loadTasks());

		expect(isHttpError(cause, 404)).toBe(true);
		expect(cause).toMatchObject({ body: { message: 'Cette tâche est introuvable.' } });
	});

	it('falls back to the shared server failure message when nothing is explained', async () => {
		server.mockResolvedValue(Response.json({ unexpected: true }, { status: 500 }));

		const cause = await failure(loadTasks());

		expect(isHttpError(cause, 500)).toBe(true);
		expect(cause).toMatchObject({ body: { message: SERVER_FAILURE_MESSAGE } });
	});
});

describe('send', () => {
	it('returns the parsed body on success', async () => {
		server.mockResolvedValue(Response.json({ household: { name: 'La cabane' } }));

		expect(await send(api.household.$get())).toEqual({ household: { name: 'La cabane' } });
	});
});

describe('hasSession on the web', () => {
	it('is true when the server returns a session', async () => {
		server.mockResolvedValue(Response.json({ user: { id: 'u1' } }));

		expect(await hasSession()).toBe(true);
	});

	it('is false when the server returns no session', async () => {
		server.mockResolvedValue(Response.json(null));

		expect(await hasSession()).toBe(false);
	});

	it('is false when the server rejects the request', async () => {
		server.mockResolvedValue(Response.json({ error: 'Reconnecte-toi.' }, { status: 401 }));

		expect(await hasSession()).toBe(false);
	});

	it('is false when the network is down', async () => {
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		expect(await hasSession()).toBe(false);
	});
});

describe('isServerUp', () => {
	it('is up when the server answers below 500', async () => {
		server.mockResolvedValue(Response.json({ error: 'Crée ou rejoins un foyer.' }, { status: 403 }));

		expect(await isServerUp()).toBe(true);
	});

	it('is down on a server error', async () => {
		server.mockResolvedValue(Response.json({ error: 'boom' }, { status: 500 }));

		expect(await isServerUp()).toBe(false);
	});

	it('is down when the network fails', async () => {
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		expect(await isServerUp()).toBe(false);
	});
});

describe('webOrigin', () => {
	it('is the page origin when no API origin is set', () => {
		expect(webOrigin()).toBe('http://localhost:5173');
	});
});
