<script lang="ts">
	import type { ObjectName } from '../brand/icons/objects.ts';
	import Button from './Button.svelte';
	import Pill from './Pill.svelte';
	import Progress from './Progress.svelte';
	import Tile from './Tile.svelte';

	let {
		title,
		object,
		current,
		target,
		bonus,
		onadvance
	}: { title: string; object: ObjectName; current: number; target: number; bonus: number; onadvance?: () => void } = $props();

	const complete = $derived(current >= target);
</script>

<article class={['quest', complete && 'complete']}>
	<header>
		<Tile {object} size={58} tone="hero" />
		<div>
			<h3>{title}</h3>
			<p>{complete ? 'Quête accomplie, ensemble.' : `${current} sur ${target}`}</p>
		</div>
		<Pill tone="spark" object="spark">+{bonus}</Pill>
	</header>
	<footer>
		<Progress value={current} max={target} label="Avancement de la quête {title}" segmented={target <= 10} />
		{#if complete}
			<Button size="s" variant="spark" onclick={onadvance}>Encaisser</Button>
		{:else}
			<Button size="s" glyph="plus" onclick={onadvance}>1</Button>
		{/if}
	</footer>
</article>

<style>
	.quest {
		display: grid;
		gap: 16px;
		padding: 16px;
		border: 2px solid var(--line);
		border-radius: var(--radius-l);
		background: var(--surface);
	}

	header,
	footer {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	header > div {
		flex: 1;
		min-width: 0;
	}

	h3 {
		margin: 0 0 4px;
		color: var(--ink);
		font: 700 1.1875rem/1.2 var(--type-display);
		text-wrap: balance;
	}

	p {
		margin: 0;
		color: var(--ink-soft);
		font: 600 0.9375rem/1.3 var(--type-body);
	}

	.complete {
		border-color: var(--spark);
	}
</style>
