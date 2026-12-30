import { refreshAll } from '$app/navigation';
import { formatDueLabel } from '@homequest/domain';
import { createAction } from '#lib/api/action.svelte.ts';
import { api, send } from '#lib/api/client.ts';
import { tapFeedback } from '#lib/native/haptics.ts';
import type { Celebration } from './celebration.svelte.ts';
import type { Cheer } from './cheer.svelte.ts';
import type { PlannedTask } from './today.ts';
import type { UndoToast } from './undo-toast.svelte.ts';

export function createTaskGestures({
	today,
	toast,
	cheer,
	celebration
}: {
	today: () => string;
	toast: UndoToast;
	cheer: Cheer;
	celebration: Celebration;
}) {
	let pendingId = $state<string | null>(null);

	const complete = createAction(async (task: PlannedTask) => {
		pendingId = task.id;
		void tapFeedback();
		try {
			const { credited, completionId, title, points, wonQuest } = await send(
				api.tasks[':id'].complete.$post({
					param: { id: task.id },
					json: { lastCompletionId: task.lastCompletionId, seenDueOn: task.nextDueOn }
				})
			);
			await refreshAll();
			if (credited) {
				cheer.start();
				toast.show({ text: `${title}, +${points}`, undo: () => undo.run(completionId) });
			}
			if (wonQuest) celebration.start({ kind: 'quest', ...wonQuest });
		} finally {
			pendingId = null;
		}
	});

	const undo = createAction(async (completionId: string) => {
		pendingId = completionId;
		toast.dismiss();
		cheer.stop();
		try {
			await send(api.tasks.completions[':id'].$delete({ param: { id: completionId } }));
			await refreshAll();
		} finally {
			pendingId = null;
		}
	});

	const skip = createAction(async (task: PlannedTask) => {
		pendingId = task.id;
		try {
			const { skipped, nextDueOn } = await send(
				api.tasks[':id'].skip.$post({
					param: { id: task.id },
					json: { lastCompletionId: task.lastCompletionId, seenDueOn: task.nextDueOn }
				})
			);
			await refreshAll();
			if (skipped)
				toast.show({
					text: `« ${task.title} » sautée, ${formatDueLabel(nextDueOn, today()).toLowerCase()}`,
					undo: () => unskip.run(task.id)
				});
		} finally {
			pendingId = null;
		}
	});

	const unskip = createAction(async (id: string) => {
		toast.dismiss();
		await send(api.tasks[':id'].skip.$delete({ param: { id } }));
		await refreshAll();
	});

	const toggleShared = createAction(async (task: PlannedTask) => {
		const shared = !task.shared;
		await send(api.tasks[':id'].shared.$put({ param: { id: task.id }, json: { shared } }));
		await refreshAll();
		toast.show({
			text: shared ? `« ${task.title} » est maintenant à deux` : `« ${task.title} » n’est plus à deux`,
			undo: () => toggleShared.run({ ...task, shared })
		});
	});

	const failure = $derived(complete.error ?? undo.error ?? skip.error ?? unskip.error ?? toggleShared.error);

	return {
		get pendingId() {
			return pendingId;
		},
		get failure() {
			return failure;
		},
		complete,
		undo,
		skip,
		unskip,
		toggleShared
	};
}
