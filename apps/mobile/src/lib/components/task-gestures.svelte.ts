import { refreshAll } from '$app/navigation';
import { formatDueLabel } from '@homequest/domain';
import { SvelteMap } from 'svelte/reactivity';
import { attempt } from '#lib/api/action.svelte.ts';
import { api, send } from '#lib/api/client.ts';
import { tapFeedback } from '#lib/device/haptics.ts';
import type { Celebration } from './celebration.svelte.ts';
import type { Timed } from './timed.svelte.ts';
import type { PlannedTask } from './today.ts';

export type Message = { text: string; undo?: () => void };
export type Saving = 'tick' | 'skip';

export function createTaskGestures({
	today,
	toast,
	cheer,
	celebration
}: {
	today: () => string;
	toast: Timed<Message>;
	cheer: Timed<true>;
	celebration: Celebration;
}) {
	const savingById = new SvelteMap<string, Saving>();

	async function tryOrTell(job: () => Promise<void>) {
		const failure = await attempt(job);
		if (failure) toast.show({ text: failure });
	}

	async function save(id: string, saving: Saving, job: () => Promise<void>) {
		savingById.set(id, saving);
		await tryOrTell(job);
		savingById.delete(id);
	}

	const complete = (task: PlannedTask) =>
		save(task.id, 'tick', async () => {
			void tapFeedback();
			const { credited, completionId, title, points, wonQuest } = await send(
				api.tasks[':id'].complete.$post({
					param: { id: task.id },
					json: { lastCompletionId: task.lastCompletionId, seenDueOn: task.nextDueOn }
				})
			);
			await refreshAll();
			if (credited) {
				cheer.show(true);
				toast.show({ text: `${title}, +${points}`, undo: () => undo(completionId) });
			}
			if (wonQuest) celebration.start({ kind: 'quest', ...wonQuest });
		});

	const undo = (completionId: string) =>
		save(completionId, 'tick', async () => {
			toast.clear();
			cheer.clear();
			await send(api.tasks.completions[':id'].$delete({ param: { id: completionId } }));
			await refreshAll();
		});

	const skip = (task: PlannedTask) =>
		save(task.id, 'skip', async () => {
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
					undo: () => unskip(task.id)
				});
		});

	const unskip = (id: string) =>
		tryOrTell(async () => {
			toast.clear();
			await send(api.tasks[':id'].skip.$delete({ param: { id } }));
			await refreshAll();
		});

	const toggleShared = (task: PlannedTask) =>
		tryOrTell(async () => {
			const shared = !task.shared;
			await send(api.tasks[':id'].shared.$put({ param: { id: task.id }, json: { shared } }));
			await refreshAll();
			toast.show({
				text: shared ? `« ${task.title} » est maintenant à deux` : `« ${task.title} » n’est plus à deux`,
				undo: () => toggleShared({ ...task, shared })
			});
		});

	return { saving: (id: string) => savingById.get(id), complete, undo, skip, toggleShared };
}
