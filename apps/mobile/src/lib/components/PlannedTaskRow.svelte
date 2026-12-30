<script lang="ts">
	import { canSkip } from '@homequest/domain';
	import { formatDueLabel } from '@homequest/domain';
	import Check from '#lib/ui/Check.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import SwipeRow from '#lib/ui/SwipeRow.svelte';
	import TaskCard from '#lib/ui/TaskCard.svelte';
	import type { PlannedTask } from './today.ts';

	let {
		task,
		detail,
		today,
		pending = false,
		oncomplete,
		onskip,
		ontoggleshared,
		onmenu
	}: {
		task: PlannedTask;
		detail: string;
		today: string;
		pending?: boolean;
		oncomplete: (task: PlannedTask) => void;
		onskip: (task: PlannedTask) => void;
		ontoggleshared: (task: PlannedTask) => void;
		onmenu: (task: PlannedTask) => void;
	} = $props();

	const skippable = $derived(canSkip(task, today));
	const late = $derived(task.nextDueOn < today ? formatDueLabel(task.nextDueOn, today) : undefined);
</script>

<SwipeRow
	disabled={pending}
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
		points={task.boostedPoints}
		boost={task.boostMultiplier}
		done={pending}
	>
		{#snippet control()}
			<div class="controls">
				<IconButton
					glyph="more"
					tone="quiet"
					label="Plus d’actions pour « {task.title} »"
					disabled={pending}
					onclick={() => onmenu(task)}
				/>
				<Check
					checked={pending}
					disabled={pending}
					label="Marquer « {task.title} » comme faite"
					onchange={() => oncomplete(task)}
				/>
			</div>
		{/snippet}
	</TaskCard>
</SwipeRow>

<style>
	.controls {
		display: flex;
		align-items: center;
		gap: 2px;
	}
</style>
