<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { MascotName } from '../brand/mascots/types.ts';
	import Avatar from './Avatar.svelte';

	let {
		mascot,
		action,
		onaction,
		children
	}: { mascot: MascotName; action?: string; onaction?: () => void; children: Snippet } = $props();
</script>

<div class="toast" role="status">
	<Avatar name={mascot} size={38} />
	<p>{@render children()}</p>
	{#if action}<button type="button" onclick={onaction}>{action}</button>{/if}
</div>

<style>
	.toast {
		--surface: transparent;

		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 8px 10px 12px;
		border-radius: 20px;
		background: oklch(0.27 0.06 var(--tint));
		box-shadow: 0 14px 30px -12px rgb(0 0 0 / 0.45);
		color: #fff;
	}

	p {
		flex: 1;
		min-width: 0;
		margin: 0;
		font: 700 1rem/1.25 var(--type-display);
	}

	button {
		min-height: 44px;
		padding: 0 14px;
		border: 0;
		border-radius: 14px;
		background: none;
		color: var(--spark);
		font: 800 1rem/1 var(--type-display);
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid var(--spark);
	}
</style>
