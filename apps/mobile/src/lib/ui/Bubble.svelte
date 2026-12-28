<script lang="ts">
	import type { Snippet } from 'svelte';

	let { tail = 'left', children }: { tail?: 'left' | 'bottom'; children: Snippet } = $props();
</script>

<p class={['bubble', tail]}>{@render children()}</p>

<style>
	.bubble {
		position: relative;
		width: fit-content;
		margin: 0;
		padding: 13px 18px;
		border: 2px solid var(--line);
		border-radius: 20px;
		background: var(--surface);
		color: var(--ink);
		font: 700 1.0625rem/1.3 var(--type-display);
		text-wrap: balance;
	}

	.bubble::after {
		content: '';
		position: absolute;
		width: 15px;
		height: 15px;
		border: solid var(--line);
		border-width: 0 0 2px 2px;
		border-radius: 0 0 0 5px;
		background: var(--surface);
	}

	.left::after {
		top: calc(50% - 8px);
		left: -9px;
		transform: rotate(45deg);
	}

	.bottom::after {
		bottom: -9px;
		left: calc(50% - 8px);
		transform: rotate(-45deg);
	}
</style>
