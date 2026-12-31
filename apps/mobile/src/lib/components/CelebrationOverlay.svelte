<script lang="ts">
	import { fade } from 'svelte/transition';
	import type { RosterEntry } from '#lib/brand/roster.ts';
	import Button from '#lib/ui/Button.svelte';
	import Celebration from '#lib/ui/Celebration.svelte';
	import type { Win } from './celebration.svelte.ts';

	let {
		win,
		mascot,
		balance,
		onclose
	}: {
		win: Win | null;
		mascot: RosterEntry;
		balance: number;
		onclose: () => void;
	} = $props();
</script>

{#if win}
	{const earned = $derived(win)}
	<dialog
		aria-label={earned.title}
		{onclose}
		{@attach (dialog) => dialog.showModal()}
		transition:fade={{ duration: 180 }}
	>
		<Celebration
			mascot={mascot.name}
			object={earned.icon}
			title={earned.title}
			text={earned.kind === 'reward' ? mascot.lines.love : mascot.lines.cheer}
			note={
				earned.kind === 'reward' ? `${earned.points} dépensés, reste ${balance}` : `+${earned.points} dans la cagnotte`
			}
		>
			<Button block size="l" variant="spark" onclick={onclose}>
				{earned.kind === 'reward' ? 'On en profite' : 'Quête réussie'}
			</Button>
		</Celebration>
	</dialog>
{/if}

<style>
	dialog {
		display: flex;
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		padding: 0;
		border: 0;
		overflow-y: auto;
	}
</style>
