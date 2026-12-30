<script lang="ts">
	import Glyph from '../brand/icons/Glyph.svelte';
	import type { GlyphName } from '../brand/icons/glyphs.ts';

	let {
		items,
		current,
		sidebar = false,
		onselect
	}: {
		items: { id: string; label: string; glyph: GlyphName; href?: string }[];
		current: string;
		sidebar?: boolean;
		onselect?: (id: string) => void;
	} = $props();
</script>

{#snippet content(item: { label: string; glyph: GlyphName }, active: boolean)}
	<span><Glyph name={item.glyph} size={26} tinted={active} weight={active ? 2.8 : 2.4} /></span>
	{item.label}
{/snippet}

<nav class={[sidebar && 'sidebar']} aria-label="Navigation principale">
	{#each items as item (item.id)}
		{const active = $derived(item.id === current)}
		{#if item.href}
			<a href={item.href} class={['item', active && 'active']} aria-current={active ? 'page' : undefined}>
				{@render content(item, active)}
			</a>
		{:else}
			<button
				type="button"
				class={['item', active && 'active']}
				aria-current={active ? 'page' : undefined}
				onclick={() => onselect?.(item.id)}
			>
				{@render content(item, active)}
			</button>
		{/if}
	{/each}
</nav>

<style>
	nav {
		display: flex;
		padding: 8px max(8px, calc(50% - 232px)) calc(8px + env(safe-area-inset-bottom));
		border-top: 2px solid var(--line);
		background: var(--surface);
	}

	.item {
		display: grid;
		flex: 1;
		justify-items: center;
		gap: 3px;
		min-width: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--ink-soft);
		font: 700 0.75rem/1.2 var(--type-display);
		text-decoration: none;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	span {
		display: grid;
		place-items: center;
		width: 54px;
		height: 36px;
		border-radius: 14px;
		transition:
			background 180ms ease-out,
			transform 320ms var(--spring);
	}

	.active {
		color: var(--hero-text);
	}

	.active span {
		background: var(--hero-soft);
		transform: translateY(-1px);
	}

	.item:focus-visible {
		border-radius: 14px;
		outline: 3px solid var(--hero-line);
	}

	@media (min-width: 768px) {
		.sidebar {
			flex-direction: column;
			gap: 14px;
			padding: 0;
			border: 0;
		}

		.sidebar .item {
			flex: none;
		}
	}

	@media (min-width: 1024px) {
		.sidebar {
			gap: 6px;
		}

		.sidebar .item {
			display: flex;
			align-items: center;
			gap: 12px;
			padding: 6px 12px 6px 6px;
			border-radius: 18px;
			font-size: 1.0625rem;
		}

		.sidebar .item:hover {
			background: var(--sunken);
		}

		.sidebar .active,
		.sidebar .active:hover {
			background: var(--hero-soft);
		}
	}
</style>
