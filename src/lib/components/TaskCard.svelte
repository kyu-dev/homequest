<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatDueLabel } from '#lib/dates.ts';
	import type { CompletedTask, TaskCardData } from '#lib/types.ts';

	let {
		task,
		today,
		tone = 'default',
		onCompleted,
		onPop
	}: {
		task: TaskCardData;
		today: string;
		tone?: 'overdue' | 'default' | 'soon';
		onCompleted: (completed: CompletedTask) => void;
		onPop: (origin: DOMRect, points: number) => void;
	} = $props();

	let pending = $state(false);

	const submit = enhance(({ submitter }) => {
		pending = true;
		if (submitter) onPop(submitter.getBoundingClientRect(), task.points);
		navigator.vibrate?.(15);

		return async ({ result, update }) => {
			if (result.type === 'success' && result.data?.completed) {
				onCompleted(result.data.completed as CompletedTask);
			}
			await update();
			pending = false;
		};
	});
</script>

<article class={['card flex items-center gap-3', tone === 'overdue' && 'border-peach-500/40 bg-peach-100/40']}>
	<span class="grid size-12 shrink-0 place-items-center rounded-2xl bg-cream-100 text-3xl">{task.iconEmoji}</span>
	<div class="min-w-0 flex-1">
		<h3 class="truncate text-lg leading-tight font-extrabold">{task.title}</h3>
		<p class="truncate text-xs font-bold text-charcoal-soft">
			{task.room} · {task.recurrenceLabel}
		</p>
		<p class="mt-0.5 flex items-center gap-2 text-xs font-extrabold">
			<span class="text-honey-600">+{task.points} ✨</span>
			<span class={tone === 'overdue' ? 'text-peach-600' : 'text-charcoal-soft'}>{formatDueLabel(task.nextDueOn, today)}</span>
		</p>
	</div>
	<form method="POST" action="/?/complete" {@attach submit}>
		<input type="hidden" name="taskId" value={task.id} />
		<button class={['btn', tone === 'soon' ? 'btn-soft' : 'btn-primary']} disabled={pending} aria-label="Marquer {task.title} comme faite">
			Fait !
		</button>
	</form>
</article>
