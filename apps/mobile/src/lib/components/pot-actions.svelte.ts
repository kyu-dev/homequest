import { refreshAll } from '$app/navigation';
import { attempt } from '#lib/api/action.svelte.ts';
import { api, send } from '#lib/api/client.ts';
import type { Celebration } from './celebration.svelte.ts';

export function createPotActions(celebration: Celebration) {
	let redeemingId = $state<string | null>(null);
	let failure = $state<string | null>(null);

	async function redeem({ id }: { id: string }) {
		redeemingId = id;
		failure = null;
		failure = await attempt(async () => {
			const { debited, ...reward } = await send(api.rewards[':id'].redeem.$post({ param: { id } }));
			await refreshAll();
			if (debited) celebration.start({ kind: 'reward', ...reward });
		});
		redeemingId = null;
	}

	async function togglePin({ id, pinned }: { id: string; pinned: boolean }) {
		failure = null;
		failure = await attempt(async () => {
			await send(api.rewards[':id'].pin.$put({ param: { id }, json: { pinned: !pinned } }));
			await refreshAll();
		});
	}

	return {
		get redeemingId() {
			return redeemingId;
		},
		get failure() {
			return failure;
		},
		redeem,
		togglePin
	};
}
