<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ItemIconName } from '../brand/icons/objects.ts';
	import ObjectIcon from '../brand/icons/ObjectIcon.svelte';
	import Check from './Check.svelte';
	import Pill from './Pill.svelte';
	import Tile from './Tile.svelte';

	let {
		title,
		detail,
		object,
		points,
		late,
		inQuest = false,
		done = false,
		control,
		onopen,
		onchange
	}: {
		title: string;
		detail: string;
		object: ItemIconName;
		points: number;
		late?: string | undefined;
		inQuest?: boolean;
		done?: boolean;
		control?: Snippet;
		onopen?: () => void;
		onchange?: (done: boolean) => void;
	} = $props();
</script>

<article class={['task', done && 'done', onopen && 'openable']}>
	<div class="tile">
		<Tile {object} size={54} tone={done ? 'plain' : late ? 'flame' : 'neutral'} />
		{#if inQuest && !done}
			<span class="quest"><ObjectIcon name="trophy" size={16} /><span class="sr-only">Compte pour la quête</span></span>
		{/if}
	</div>
	<div class="body">
		<h3>{title}</h3>
		<div class="meta">
			<Pill size="s" tone="spark" object="spark">{points}</Pill>
			{#if late && !done}<span class="late">{late}</span>{:else}<span>{detail}</span>{/if}
		</div>
	</div>
	{#if onopen}
		<button
			type="button"
			class="open"
			aria-haspopup="dialog"
			aria-label="Actions pour « {title} »"
			disabled={done}
			onclick={onopen}
		></button>
	{/if}
	{#if control}
		{@render control()}
	{:else}
		<Check checked={done} label="Marquer « {title} » comme faite" {onchange} />
	{/if}
</article>

<style>
	.task {
		display: flex;
		align-items: center;
		gap: 13px;
		padding: 12px 14px 12px 12px;
		border: 2px solid var(--line);
		border-radius: var(--radius-l);
		background: var(--surface);
		transition:
			background 220ms ease-out,
			border-color 220ms ease-out;
	}

	.openable {
		position: relative;
		margin-bottom: var(--edge);
		box-shadow: 0 var(--edge) 0 var(--line);
		transition:
			transform 90ms ease-out,
			box-shadow 90ms ease-out,
			background 220ms ease-out,
			border-color 220ms ease-out;
	}

	.openable:has(.open:active) {
		box-shadow: none;
		transform: translateY(var(--edge));
	}

	.open {
		position: absolute;
		inset: 0;
		border: 0;
		border-radius: inherit;
		background: none;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.open:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 3px;
	}

	.body {
		flex: 1;
		min-width: 0;
	}

	h3 {
		position: relative;
		width: fit-content;
		max-width: 100%;
		margin: 0 0 7px;
		overflow: hidden;
		color: var(--ink);
		font: 700 1.125rem/1.2 var(--type-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	h3::after {
		content: '';
		position: absolute;
		top: 52%;
		left: 0;
		width: 100%;
		height: 3px;
		border-radius: 3px;
		background: var(--hero-500);
		opacity: 0.55;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 320ms var(--settle);
	}

	.tile {
		position: relative;
		flex-shrink: 0;
	}

	.quest {
		position: absolute;
		right: -6px;
		bottom: -6px;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border: 2px solid var(--surface);
		border-radius: 50%;
		background: var(--spark-soft);
	}

	.meta {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		color: var(--ink-soft);
		font: 600 0.875rem/1.2 var(--type-body);
	}

	.meta > span:last-child {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.late {
		color: var(--flame-text);
		font-weight: 700;
	}

	.done {
		border-color: transparent;
		box-shadow: none;
		background: var(--hero-soft);
	}

	.done h3 {
		color: var(--ink-soft);
	}

	.done h3::after {
		transform: scaleX(1);
	}
</style>
