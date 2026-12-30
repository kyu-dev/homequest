<script lang="ts">
	import type { ItemIconName } from '../brand/icons/objects.ts';
	import ObjectIcon from '../brand/icons/ObjectIcon.svelte';
	import Pill from './Pill.svelte';
	import Progress from './Progress.svelte';
	import Tile from './Tile.svelte';

	let {
		title,
		object,
		goal,
		done,
		target,
		bonus,
		timeLeft,
		won = false
	}: {
		title: string;
		object: ItemIconName;
		goal: string;
		done: number;
		target: number;
		bonus: number;
		timeLeft: string;
		won?: boolean;
	} = $props();
</script>

<article class={['quest', won && 'won']}>
	<header>
		<Tile {object} size={54} tone={won ? 'spark' : 'hero'} />
		<div class="body">
			<h3>{title}</h3>
			<p>{won ? 'Quête réussie, ensemble.' : goal}</p>
		</div>
	</header>
	<div class="track">
		<Progress
			value={done}
			max={target}
			tone={won ? 'spark' : 'hero'}
			label="Avancement de la quête « {title} »"
			segmented
		/>
		<Pill tone="spark" object="spark">+{bonus}</Pill>
	</div>
	{#if !won}
		<footer>
			<span class="count"><ObjectIcon name="trophy" size={18} />{done} sur {target}</span>
			<span>Encore {timeLeft}</span>
		</footer>
	{/if}
</article>

<style>
	.quest {
		display: grid;
		gap: 12px;
		padding: 14px;
		border: 2px solid var(--hero-line);
		border-radius: var(--radius-l);
		background: var(--surface);
	}

	.won {
		border-color: var(--spark);
	}

	header {
		display: flex;
		align-items: center;
		gap: 13px;
	}

	.track {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 12px;
	}

	.body {
		flex: 1;
		min-width: 0;
	}

	h3 {
		overflow-wrap: anywhere;
		margin: 0 0 4px;
		color: var(--ink);
		font: 700 1.1875rem/1.2 var(--type-display);
		text-wrap: balance;
	}

	p,
	footer {
		margin: 0;
		color: var(--ink-soft);
		font: 600 0.9375rem/1.3 var(--type-body);
	}

	footer {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		font-variant-numeric: tabular-nums;
	}

	.count {
		display: flex;
		align-items: center;
		gap: 6px;
	}
</style>
