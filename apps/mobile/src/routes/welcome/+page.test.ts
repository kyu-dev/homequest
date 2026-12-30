import { isRedirect } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';

vi.mock('#lib/api/client.ts', () => ({ hasSession: vi.fn<() => Promise<boolean>>() }));

import { hasSession } from '#lib/api/client.ts';
import { load } from './+page.ts';

const failure = (attempt: Promise<unknown>) =>
	attempt.then(
		() => null,
		(cause: unknown) => cause
	);

describe('the welcome page load', () => {
	it('goes home when a session already exists', async () => {
		vi.mocked(hasSession).mockResolvedValue(true);

		const cause = await failure(load());

		expect(isRedirect(cause)).toBe(true);
		expect(cause).toMatchObject({ location: '/' });
	});

	it('stays on welcome when there is no session', async () => {
		vi.mocked(hasSession).mockResolvedValue(false);

		expect(await load()).toBeUndefined();
	});
});
