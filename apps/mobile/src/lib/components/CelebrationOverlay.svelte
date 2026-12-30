<script lang="ts">
	import { fade } from 'svelte/transition';
	import type { RosterEntry } from '#lib/brand/roster.ts';
	import Button from '#lib/ui/Button.svelte';
	import Celebration from '#lib/ui/Celebration.svelte';
	import type { Win } from './pot-actions.svelte.ts';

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

<svelte:window onkeydown={(event) => event.key === 'Escape' && onclose()} />

{#if win}
	{const earned = $derived(win)}
	<div
		class="celebration"
		role="dialog"
		aria-modal="true"
		aria-label={earned.title}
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
	</div>
{/if}

<style>
	.celebration {
		position: fixed;
		z-index: 50;
		inset: 0;
		display: flex;
		overflow-y: auto;
	}
</style>
