import { isHttpError, isRedirect } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';
import { load } from './+page.ts';

const member = { id: 'm1', name: 'Alex', mascot: 'piou' };
const other = { id: 'm2', name: 'Sam', mascot: 'bzou' };

const event = (id: string) =>
	({ params: { id }, parent: async () => ({ member, members: [member, other] }) }) as Parameters<typeof load>[0];
const failure = (attempt: unknown) =>
	Promise.resolve(attempt).then(
		() => null,
		(cause: unknown) => cause
	);

describe('the member page load', () => {
	it('sends a member back to the list when they open their own page', async () => {
		const cause = await failure(load(event('m1')));

		expect(isRedirect(cause)).toBe(true);
		expect(cause).toMatchObject({ location: '/members' });
	});

	it('returns the person for another member of the household', async () => {
		expect(await load(event('m2'))).toEqual({ person: other });
	});

	it('is a 404 for someone who is not in the household', async () => {
		const cause = await failure(load(event('ghost')));

		expect(isHttpError(cause, 404)).toBe(true);
	});
});
