import { isHttpError, isRedirect } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, load } from './client.ts';
import { forgetToken, readToken, saveToken } from './session.ts';

const stored = new Map<string, string>();
const server = vi.fn<typeof fetch>();
const loadTasks = () => load(() => api.tasks.$get());
const failure = (attempt: Promise<unknown>) =>
	attempt.then(
		() => null,
		(cause: unknown) => cause
	);

vi.stubGlobal('fetch', server);
vi.stubGlobal('localStorage', {
	getItem: (key: string) => stored.get(key) ?? null,
	setItem: (key: string, value: string) => stored.set(key, value),
	removeItem: (key: string) => stored.delete(key)
});

beforeEach(async () => {
	server.mockReset();
	await saveToken('valid');
});

describe('load', () => {
	it('sends the session token and returns the answer', async () => {
		server.mockResolvedValue(Response.json({ tasks: [] }));

		expect(await loadTasks()).toEqual({ tasks: [] });

		expect(new Headers(server.mock.calls[0]?.[1]?.headers).get('Authorization')).toBe('Bearer valid');
	});

	it('goes to the welcome screen without calling the server when signed out', async () => {
		await forgetToken();
		expect(await failure(loadTasks())).toMatchObject({ location: '/welcome' });
		expect(server).not.toHaveBeenCalled();
	});

	it('forgets the session on a 401 and goes to the welcome screen', async () => {
		server.mockResolvedValue(Response.json({ error: 'Reconnecte-toi.' }, { status: 401 }));

		const cause = await failure(loadTasks());

		expect(isRedirect(cause)).toBe(true);
		expect(cause).toMatchObject({ location: '/welcome' });
		expect([await readToken(), stored.size]).toEqual([null, 0]);
	});

	it('keeps the session on a 403 and asks for a household', async () => {
		server.mockResolvedValue(Response.json({ error: 'Crée ou rejoins un foyer.' }, { status: 403 }));

		expect(await failure(loadTasks())).toMatchObject({ location: '/welcome/household' });

		expect(await readToken()).toBe('valid');
	});

	it('keeps the session and says so when the network is down', async () => {
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		const cause = await failure(loadTasks());

		expect(isHttpError(cause, 503)).toBe(true);
		expect(cause).toMatchObject({ body: { message: 'Pas de connexion. Réessaie dans un instant.' } });
		expect(await readToken()).toBe('valid');
	});
});

describe('the session token', () => {
	it('is read from storage once, then kept in memory', async () => {
		vi.resetModules();
		const session = await import('./session.ts');
		stored.set('hq_session', 'stored');
		expect(await session.readToken()).toBe('stored');

		stored.set('hq_session', 'changed');

		expect(await session.readToken()).toBe('stored');
	});

	it('is read again after a storage failure', async () => {
		vi.resetModules();
		const session = await import('./session.ts');
		vi.spyOn(localStorage, 'getItem').mockImplementationOnce(() => {
			throw new Error('Keychain is locked');
		});

		await expect(session.readToken()).rejects.toThrow('Keychain is locked');

		expect(await session.readToken()).toBe('valid');
	});

	it('is erased from memory and storage when forgotten', async () => {
		await forgetToken();
		expect([await readToken(), stored.has('hq_session')]).toEqual([null, false]);
	});
});
