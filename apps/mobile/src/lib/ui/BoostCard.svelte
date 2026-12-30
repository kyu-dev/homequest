<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ItemIconName } from '../brand/icons/objects.ts';
	import Pill from './Pill.svelte';
	import Tile from './Tile.svelte';

	let {
		title,
		detail,
		multiplier,
		object,
		corner
	}: { title: string; detail: string; multiplier: number; object: ItemIconName; corner?: Snippet } = $props();
</script>

<article class="boost">
	<Tile {object} size={50} tone="flame" />
	<div class="body">
		<h3>{title}</h3>
		<p>{detail}</p>
	</div>
	<Pill tone="flame" object="flame">×{multiplier}</Pill>
	{@render corner?.()}
</article>

<style>
	.boost {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 10px 12px 12px;
		border: 2px solid var(--flame);
		border-radius: var(--radius-l);
		background: var(--flame-soft);
	}

	.body {
		flex: 1;
		min-width: 0;
	}

	h3 {
		margin: 0 0 4px;
		overflow: hidden;
		color: var(--ink);
		font: 800 1.0625rem/1.2 var(--type-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	p {
		margin: 0;
		color: var(--flame-text);
		font: 700 0.875rem/1.25 var(--type-body);
	}
</style>
