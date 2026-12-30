import { isRedirect } from '@sveltejs/kit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.ts';

const invite = {
	householdName: 'La cabane',
	creatorName: 'Alex',
	memberName: 'Sam',
	memberMascot: 'bzou',
	alreadyYours: false,
	connectedAs: null
};

let inviteBody: { invite: unknown } = { invite: null };
let sessionOk = false;

const server = vi.fn<typeof fetch>((input: RequestInfo | URL) => {
	const url = String(input);
	if (url.includes('get-session')) {
		return Promise.resolve(
			sessionOk ? Response.json({ user: { id: 'u1' } }) : Response.json({ error: 'Reconnecte-toi.' }, { status: 401 })
		);
	}
	return Promise.resolve(Response.json(inviteBody));
});
vi.stubGlobal('fetch', server);

const event = () =>
	({ params: { token: 'tok-123' }, parent: async () => ({ mascot: 'piou' }) }) as Parameters<typeof load>[0];
const failure = (attempt: unknown) =>
	Promise.resolve(attempt).then(
		() => null,
		(cause: unknown) => cause
	);

beforeEach(() => {
	inviteBody = { invite: { ...invite } };
	sessionOk = false;
});

describe('the join page load', () => {
	it('goes home when the invite is already yours', async () => {
		inviteBody = { invite: { ...invite, alreadyYours: true } };

		const cause = await failure(load(event()));

		expect(isRedirect(cause)).toBe(true);
		expect(cause).toMatchObject({ location: '/' });
	});

	it('returns the invite and the member mascot when signed out', async () => {
		expect(await load(event())).toEqual({ invite: { ...invite }, signedIn: false, mascot: 'bzou' });
	});

	it('reports the session when signed in', async () => {
		sessionOk = true;

		expect(await load(event())).toMatchObject({ signedIn: true, mascot: 'bzou' });
	});

	it('keeps the current mascot when the invite is for someone else on this device', async () => {
		inviteBody = { invite: { ...invite, connectedAs: 'Alex' } };

		expect(await load(event())).toMatchObject({ mascot: 'piou' });
	});

	it('falls back to the current mascot when the invite is gone', async () => {
		inviteBody = { invite: null };

		expect(await load(event())).toMatchObject({ invite: null, mascot: 'piou' });
	});
});
