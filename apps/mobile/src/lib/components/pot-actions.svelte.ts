import { refreshAll } from '$app/navigation';
import { createAction } from '#lib/api/action.svelte.ts';
import { api, send } from '#lib/api/client.ts';
import { successFeedback } from '#lib/native/haptics.ts';

export type Win = { kind: 'reward' | 'quest'; icon: string; title: string; points: number };

export function createPotActions() {
	let win = $state<Win | null>(null);
	let pendingId = $state<string | null>(null);

	async function whilePending(id: string, change: () => Promise<Win | null>) {
		pendingId = id;
		try {
			const earned = await change();
			await refreshAll();
			if (!earned) return;
			win = earned;
			void successFeedback();
		} finally {
			pendingId = null;
		}
	}

	const redeem = createAction(({ id, lastRedemptionId }: { id: string; lastRedemptionId: string | null }) =>
		whilePending(id, async () => {
			const { debited, ...reward } = await send(
				api.rewards[':id'].redeem.$post({ param: { id }, json: { lastRedemptionId } })
			);
			return debited ? { kind: 'reward', ...reward } : null;
		})
	);

	const advance = createAction(({ id, currentCount }: { id: string; currentCount: number }) =>
		whilePending(id, async () => {
			const { completed } = await send(
				api.rewards.quests[':id'].advance.$post({ param: { id }, json: { currentCount } })
			);
			return completed && { kind: 'quest', ...completed };
		})
	);

	const togglePin = createAction(async (reward: { id: string; pinned: boolean }) => {
		await send(api.rewards[':id'].pin.$put({ param: { id: reward.id }, json: { pinned: !reward.pinned } }));
		await refreshAll();
	});

	const removeQuest = createAction(async (id: string) => {
		await send(api.rewards.quests[':id'].$delete({ param: { id } }));
		await refreshAll();
	});

	const stopBoost = createAction(async (id: string) => {
		await send(api.boosts[':id'].$delete({ param: { id } }));
		await refreshAll();
	});

	const failure = $derived(redeem.error ?? advance.error ?? togglePin.error ?? removeQuest.error ?? stopBoost.error);

	return {
		get win() {
			return win;
		},
		get pendingId() {
			return pendingId;
		},
		get failure() {
			return failure;
		},
		dismissWin() {
			win = null;
		},
		redeem,
		advance,
		togglePin,
		removeQuest,
		stopBoost
	};
}
