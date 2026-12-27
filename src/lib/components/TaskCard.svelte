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

<article class={['card flex items-center gap-3 p-3.5', tone === 'overdue' && 'border-peach-500/30 bg-linear-to-r from-peach-100/70 to-white']}>
	<span class={['tile size-13 text-[1.75rem]', tone === 'overdue' ? 'bg-white' : tone === 'soon' ? 'bg-lavender-50' : 'bg-sage-100/70']}>{task.iconEmoji}</span>
	<div class="min-w-0 flex-1">
		<h3 class="truncate text-[1.05rem] leading-tight font-black">{task.title}</h3>
		<p class="mt-0.5 truncate text-xs font-bold text-charcoal-soft">{task.room} · {task.recurrenceLabel}</p>
		<p class="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-black">
			<span class="rounded-full bg-honey-100 px-2 py-0.5 text-honey-600">+{task.points} ✨</span>
			<span class={['rounded-full px-2 py-0.5', tone === 'overdue' ? 'bg-peach-100 text-peach-600' : 'bg-cream-100 text-charcoal-soft']}>{formatDueLabel(task.nextDueOn, today)}</span>
		</p>
	</div>
	<form method="POST" action="/?/complete" {@attach submit}>
		<input type="hidden" name="taskId" value={task.id} />
		<button class={['btn px-4', tone === 'soon' ? 'btn-soft' : 'btn-primary']} disabled={pending} aria-label="Marquer {task.title} comme faite">
			Fait !
		</button>
	</form>
</article>
