<script lang="ts">
	import { canSkip } from '@homequest/domain';
	import type { MascotName } from '#lib/brand/mascots/types.ts';
	import Button from '#lib/ui/Button.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import type { PlannedTask } from './today.ts';

	let {
		task,
		today,
		mascot,
		open = $bindable(false),
		onskip,
		ontoggleshared
	}: {
		task: PlannedTask;
		today: string;
		mascot: MascotName;
		open?: boolean;
		onskip: (task: PlannedTask) => void;
		ontoggleshared: (task: PlannedTask) => void;
	} = $props();

	const skippable = $derived(canSkip(task, today));
</script>

<Sheet bind:open {mascot} title={task.title} text="Que veux-tu faire avec cette tâche ?">
	{#if skippable}
		<Button
			variant="secondary"
			size="l"
			block
			glyph="moon"
			onclick={() => {
				open = false;
				onskip(task);
			}}
		>
			Sauter cette fois
		</Button>
	{/if}
	<Button
		variant="secondary"
		size="l"
		block
		glyph="couple"
		onclick={() => {
			open = false;
			ontoggleshared(task);
		}}
	>
		{task.shared ? 'Ne plus faire à deux' : 'Faire à deux'}
	</Button>
	<Button variant="ghost" block href="/tasks/{task.id}">Ouvrir la tâche</Button>
	<Button variant="ghost" block onclick={() => (open = false)}>Fermer</Button>
</Sheet>
