<script lang="ts">
	import type { Snippet } from 'svelte';
	import Glyph from '../brand/icons/Glyph.svelte';
	import type { ItemIconName } from '../brand/icons/objects.ts';
	import Tile from './Tile.svelte';

	let {
		href,
		title,
		detail,
		object,
		muted = false,
		lead,
		trail
	}: {
		href: string;
		title: string;
		detail?: string;
		object?: ItemIconName;
		muted?: boolean;
		lead?: Snippet;
		trail?: Snippet;
	} = $props();
</script>

<a {href} class={['link-card', muted && 'muted']}>
	{#if lead}{@render lead()}{:else if object}<Tile {object} size={50} />{/if}
	<span class="body">
		<b>{title}</b>
		{#if detail}<small>{detail}</small>{/if}
	</span>
	{@render trail?.()}
	<Glyph name="next" size={20} weight={3} />
</a>

<style>
	.link-card {
		display: flex;
		align-items: center;
		gap: 13px;
		margin-bottom: var(--edge);
		padding: 11px 12px;
		border-radius: var(--radius-l);
		background: var(--surface);
		box-shadow:
			inset 0 0 0 2px var(--line),
			0 var(--edge) 0 var(--line);
		color: var(--ink-soft);
		text-decoration: none;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 90ms ease-out,
			box-shadow 90ms ease-out;
	}

	.link-card:active {
		transform: translateY(var(--edge));
		box-shadow: inset 0 0 0 2px var(--line);
	}

	.link-card:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 3px;
	}

	.body {
		display: grid;
		flex: 1;
		gap: 4px;
		min-width: 0;
	}

	b,
	small {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	b {
		color: var(--ink);
		font: 700 1.125rem/1.2 var(--type-display);
	}

	small {
		font: 600 0.875rem/1.2 var(--type-body);
	}

	.muted {
		--surface: transparent;
	}

	.muted b {
		color: var(--ink-soft);
	}
</style>
