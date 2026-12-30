import { refreshAll } from '$app/navigation';
import { createAction } from '#lib/api/action.svelte.ts';
import { api, send } from '#lib/api/client.ts';
import type { Celebration } from './celebration.svelte.ts';

export function createPotActions(celebration: Celebration) {
	let pendingId = $state<string | null>(null);

	const redeem = createAction(async ({ id, lastRedemptionId }: { id: string; lastRedemptionId: string | null }) => {
		pendingId = id;
		try {
			const { debited, ...reward } = await send(
				api.rewards[':id'].redeem.$post({ param: { id }, json: { lastRedemptionId } })
			);
			await refreshAll();
			if (debited) celebration.start({ kind: 'reward', ...reward });
		} finally {
			pendingId = null;
		}
	});

	const togglePin = createAction(async (reward: { id: string; pinned: boolean }) => {
		await send(api.rewards[':id'].pin.$put({ param: { id: reward.id }, json: { pinned: !reward.pinned } }));
		await refreshAll();
	});

	const failure = $derived(redeem.error ?? togglePin.error);

	return {
		get pendingId() {
			return pendingId;
		},
		get failure() {
			return failure;
		},
		redeem,
		togglePin
	};
}
