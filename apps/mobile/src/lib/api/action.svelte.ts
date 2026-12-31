import { refreshAll } from '$app/navigation';
import { describeFailure } from '#lib/errors.ts';
import { ApiError } from './client.ts';

const STALE_SCREEN = [401, 403, 404, 409];

export async function attempt(job: () => Promise<void>): Promise<string | null> {
	try {
		await job();
		return null;
	} catch (cause) {
		if (cause instanceof ApiError && STALE_SCREEN.includes(cause.status)) await refreshAll();
		return describeFailure(cause);
	}
}

export function createAction<Args extends unknown[]>(run: (...args: Args) => Promise<void>) {
	let pending = $state(false);
	let error = $state<string | null>(null);

	return {
		get pending() {
			return pending;
		},
		get error() {
			return error;
		},
		async run(...args: Args) {
			pending = true;
			error = null;
			error = await attempt(() => run(...args));
			pending = false;
		}
	};
}
