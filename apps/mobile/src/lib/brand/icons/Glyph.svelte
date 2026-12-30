<script lang="ts">
	import { glyphs, type GlyphName } from './glyphs.ts';

	let {
		name,
		size = 24,
		tinted = false,
		weight = 2.6
	}: { name: GlyphName; size?: number; tinted?: boolean | undefined; weight?: number } = $props();

	const glyph = $derived(glyphs[name]);
</script>

<svg viewBox="0 0 24 24" width={size} height={size} class="glyph" fill="none" aria-hidden="true">
	{#if tinted && glyph.tint}<path d={glyph.tint} fill="currentColor" opacity="0.28" />{/if}
	<path d={glyph.line} stroke="currentColor" stroke-width={weight} stroke-linecap="round" stroke-linejoin="round" />
</svg>

<style>
	.glyph {
		display: block;
		flex-shrink: 0;
	}
</style>
