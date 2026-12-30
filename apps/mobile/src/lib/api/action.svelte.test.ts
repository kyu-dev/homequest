import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/navigation', () => ({ refreshAll: vi.fn<() => Promise<void>>(() => Promise.resolve()) }));

import { refreshAll } from '$app/navigation';
import { FriendlyError } from '#lib/errors.ts';
import { createAction } from './action.svelte.ts';
import { ApiError } from './client.ts';

const failingWith = (cause: unknown) => createAction(() => Promise.reject(cause));

beforeEach(() => {
	vi.stubGlobal('navigator', { onLine: true });
	vi.mocked(refreshAll).mockClear();
});

describe('createAction', () => {
	it('hands the arguments to the job', async () => {
		const job = vi.fn<(a: number, b: string) => Promise<void>>(() => Promise.resolve());
		const action = createAction(job);

		await action.run(3, 'salut');

		expect(job).toHaveBeenCalledWith(3, 'salut');
	});

	it('is pending while the job runs, then rests', async () => {
		let release = () => {};
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});
		const action = createAction(() => gate);

		const running = action.run();
		expect(action.pending).toBe(true);

		release();
		await running;
		expect(action.pending).toBe(false);
	});

	it('stays quiet when the job succeeds', async () => {
		const action = createAction(() => Promise.resolve());

		await action.run();

		expect(action.error).toBeNull();
	});

	it('clears the previous error when a new run starts', async () => {
		let release = () => {};
		const job = vi.fn<() => Promise<void>>();
		job.mockRejectedValueOnce(new FriendlyError('Raté.'));
		job.mockImplementationOnce(
			() =>
				new Promise<void>((resolve) => {
					release = resolve;
				})
		);
		const action = createAction(job);
		await action.run();
		expect(action.error).toBe('Raté.');

		const running = action.run();
		expect(action.error).toBeNull();

		release();
		await running;
	});

	it('shows the friendly message when the job fails', async () => {
		const action = failingWith(new FriendlyError('Ce lien vient de servir.'));

		await action.run();

		expect(action.error).toBe('Ce lien vient de servir.');
	});

	it('rests even when the job fails', async () => {
		const action = failingWith(new FriendlyError('Raté.'));

		await action.run();

		expect(action.pending).toBe(false);
	});

	it('refreshes the screen on a 401', async () => {
		const action = failingWith(new ApiError(401, 'Reconnecte-toi.'));

		await action.run();

		expect(refreshAll).toHaveBeenCalled();
	});

	it('refreshes the screen on a 403', async () => {
		const action = failingWith(new ApiError(403, 'Crée ou rejoins un foyer.'));

		await action.run();

		expect(refreshAll).toHaveBeenCalled();
	});

	it('refreshes the screen on a 404', async () => {
		const action = failingWith(new ApiError(404, 'Introuvable'));

		await action.run();

		expect(refreshAll).toHaveBeenCalled();
	});

	it('refreshes the screen on a 409', async () => {
		const action = failingWith(new ApiError(409, 'Ce lien vient de servir.'));

		await action.run();

		expect(refreshAll).toHaveBeenCalled();
	});

	it('keeps the screen on a server error', async () => {
		const action = failingWith(new ApiError(500, 'Ça a coincé.'));

		await action.run();

		expect(refreshAll).not.toHaveBeenCalled();
	});

	it('keeps the screen when offline', async () => {
		const action = failingWith(new ApiError(503, 'Pas de connexion.'));

		await action.run();

		expect(refreshAll).not.toHaveBeenCalled();
	});

	it('keeps the screen on an unexpected bug', async () => {
		const action = failingWith(new Error('boom'));

		await action.run();

		expect(refreshAll).not.toHaveBeenCalled();
	});
});
