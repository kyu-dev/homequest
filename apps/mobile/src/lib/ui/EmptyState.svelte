<script lang="ts">
	import type { Snippet } from 'svelte';
	import Mascot from '../brand/mascots/Mascot.svelte';
	import type { MascotMood, MascotName } from '../brand/mascots/types.ts';

	let {
		mascot,
		mood = 'happy',
		title,
		text,
		children
	}: { mascot?: MascotName; mood?: MascotMood; title: string; text: string; children?: Snippet } = $props();
</script>

<div class="empty">
	{#if mascot}<Mascot name={mascot} {mood} size={132} />{/if}
	<h3>{title}</h3>
	<p>{text}</p>
	{@render children?.()}
</div>

<style>
	.empty {
		display: grid;
		justify-items: center;
		padding: 22px 20px 20px;
		border-radius: var(--radius-l);
		background: var(--hero-soft);
		text-align: center;
	}

	h3 {
		margin: 12px 0 0;
		color: var(--ink);
		font: 800 1.3125rem/1.15 var(--type-display);
		text-wrap: balance;
	}

	p {
		max-width: 26em;
		margin: 6px 0 16px;
		color: var(--ink-soft);
		font: 500 1rem/1.4 var(--type-body);
		text-wrap: balance;
	}
</style>
