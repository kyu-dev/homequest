<script lang="ts">
	import Glyph from '../brand/icons/Glyph.svelte';
	import type { GlyphName } from '../brand/icons/glyphs.ts';

	let {
		glyph,
		label,
		tone = 'neutral',
		disabled = false,
		onclick
	}: { glyph: GlyphName; label: string; tone?: 'neutral' | 'hero'; disabled?: boolean; onclick?: () => void } = $props();
</script>

<button type="button" class={['icon-button', tone]} aria-label={label} {disabled} {onclick}>
	<Glyph name={glyph} size={22} weight={3} />
</button>

<style>
	.icon-button {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: 44px;
		height: 44px;
		margin: 0 0 var(--edge);
		padding: 0;
		border: 0;
		border-radius: 15px;
		background: var(--surface);
		box-shadow:
			inset 0 0 0 2px var(--line),
			0 var(--edge) 0 var(--line-strong);
		color: var(--ink);
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 90ms ease-out,
			box-shadow 90ms ease-out;
	}

	.hero {
		background: var(--hero-500);
		box-shadow:
			inset 0 2px 0 rgb(255 255 255 / 0.36),
			0 var(--edge) 0 var(--hero-600);
		color: var(--on-hero);
	}

	.icon-button:active:not(:disabled) {
		transform: translateY(var(--edge));
		box-shadow: inset 0 0 0 2px var(--line-strong);
	}

	.icon-button:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 4px;
	}

	.icon-button:disabled {
		color: var(--line-strong);
		cursor: not-allowed;
	}
</style>
