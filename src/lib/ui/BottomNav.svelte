<script lang="ts">
	import Glyph from '../brand/icons/Glyph.svelte';
	import type { GlyphName } from '../brand/icons/glyphs.ts';

	let {
		items,
		current,
		onselect
	}: { items: { id: string; label: string; glyph: GlyphName }[]; current: string; onselect?: (id: string) => void } = $props();
</script>

<nav aria-label="Navigation principale">
	{#each items as item (item.id)}
		<button type="button" class={[item.id === current && 'active']} aria-current={item.id === current ? 'page' : undefined} onclick={() => onselect?.(item.id)}>
			<span><Glyph name={item.glyph} size={26} tinted={item.id === current} weight={item.id === current ? 2.8 : 2.4} /></span>
			{item.label}
		</button>
	{/each}
</nav>

<style>
	nav {
		display: flex;
		padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
		border-top: 2px solid var(--line);
		background: var(--surface);
	}

	button {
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

	button:focus-visible {
		border-radius: 14px;
		outline: 3px solid var(--hero-line);
	}
</style>
