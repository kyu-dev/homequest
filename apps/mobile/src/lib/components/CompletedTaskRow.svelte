<script lang="ts">
	import { formatTime } from '@homequest/domain';
	import Check from '#lib/ui/Check.svelte';
	import TaskCard from '#lib/ui/TaskCard.svelte';
	import { completionCredit, type Completion } from './today.ts';

	let {
		completion,
		timezone,
		pending = false,
		onundo
	}: {
		completion: Completion;
		timezone: string;
		pending?: boolean;
		onundo: (completionId: string) => void;
	} = $props();

	const detail = $derived(
		`${completionCredit(completion.participantNames)}, ${formatTime(new Date(completion.completedAt), timezone)}${
			completion.multiplier > 1 ? `, bonus ×${completion.multiplier}` : ''
		}`
	);
</script>

<TaskCard title={completion.title} {detail} object={completion.icon} points={completion.pointsAwarded} done>
	{#snippet control()}
		<Check
			checked
			disabled={!completion.undoable || pending}
			label="Annuler « {completion.title} »"
			onchange={() => onundo(completion.id)}
		/>
	{/snippet}
</TaskCard>
