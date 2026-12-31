<script lang="ts">
	import { canSkip, formatDueLabel } from '@homequest/domain';
	import Check from '#lib/ui/Check.svelte';
	import SwipeRow from '#lib/ui/SwipeRow.svelte';
	import TaskCard from '#lib/ui/TaskCard.svelte';
	import type { Saving } from './task-gestures.svelte.ts';
	import type { PlannedTask } from './today.ts';

	let {
		task,
		detail,
		today,
		saving,
		oncomplete,
		onskip,
		ontoggleshared,
		onmenu
	}: {
		task: PlannedTask;
		detail: string;
		today: string;
		saving: Saving | undefined;
		oncomplete: (task: PlannedTask) => void;
		onskip: (task: PlannedTask) => void;
		ontoggleshared: (task: PlannedTask) => void;
		onmenu: (task: PlannedTask) => void;
	} = $props();

	const skippable = $derived(canSkip(task, today));
	const late = $derived(task.nextDueOn < today ? formatDueLabel(task.nextDueOn, today) : undefined);
</script>

<SwipeRow
	disabled={saving !== undefined}
	leading={skippable ? { label: 'Sauter', glyph: 'moon', tone: 'calm' } : undefined}
	trailing={{ label: task.shared ? 'Plus à deux' : 'À deux', glyph: 'couple', tone: 'sunny' }}
	onleading={() => onskip(task)}
	ontrailing={() => ontoggleshared(task)}
	onmenu={() => onmenu(task)}
>
	<TaskCard
		title={task.title}
		detail={task.shared ? `${detail}, à deux` : detail}
		{late}
		object={task.icon}
		points={task.points}
		inQuest={task.inQuest}
		done={saving === 'tick'}
		onopen={() => onmenu(task)}
	>
		{#snippet control()}
			<Check
				checked={saving === 'tick'}
				disabled={saving !== undefined}
				label="Marquer « {task.title} » comme faite"
				onchange={() => oncomplete(task)}
			/>
		{/snippet}
	</TaskCard>
</SwipeRow>
