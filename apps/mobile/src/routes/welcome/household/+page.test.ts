import { isRedirect } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { load } from './+page.ts';

const server = vi.fn<typeof fetch>();
vi.stubGlobal('fetch', server);

const failure = (attempt: Promise<unknown>) =>
	attempt.then(
		() => null,
		(cause: unknown) => cause
	);

describe('the household setup load', () => {
	it('goes home when a household already exists', async () => {
		server.mockResolvedValue(Response.json({ household: { name: 'La cabane' } }));

		const cause = await failure(load());

		expect(isRedirect(cause)).toBe(true);
		expect(cause).toMatchObject({ location: '/' });
	});

	it('goes back to welcome when signed out', async () => {
		server.mockResolvedValue(Response.json({ error: 'Reconnecte-toi.' }, { status: 401 }));

		const cause = await failure(load());

		expect(cause).toMatchObject({ location: '/welcome' });
	});

	it('stays on the setup when signed in without a household', async () => {
		server.mockResolvedValue(Response.json({ error: 'Crée ou rejoins un foyer.' }, { status: 403 }));

		expect(await load()).toEqual({});
	});

	it('stays on the setup when the server is unreachable', async () => {
		server.mockRejectedValue(new TypeError('Failed to fetch'));

		expect(await load()).toEqual({});
	});
});
