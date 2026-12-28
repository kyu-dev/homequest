<script lang="ts">
	import Glyph from '../brand/icons/Glyph.svelte';
	import type { GlyphName } from '../brand/icons/glyphs.ts';

	let {
		glyph,
		label,
		tone = 'neutral',
		type = 'button',
		href,
		pressed,
		disabled = false,
		onclick
	}: {
		glyph: GlyphName;
		label: string;
		tone?: 'neutral' | 'hero' | 'quiet';
		type?: 'button' | 'submit';
		href?: string;
		pressed?: boolean;
		disabled?: boolean;
		onclick?: () => void;
	} = $props();
</script>

{#if href}
	<a {href} class={['icon-button', tone]} aria-label={label}><Glyph name={glyph} size={22} weight={3} /></a>
{:else}
	<button
		{type}
		class={['icon-button', tone, pressed && 'pressed']}
		aria-label={label}
		aria-pressed={pressed}
		{disabled}
		{onclick}
	>
		<Glyph name={glyph} size={22} weight={tone === 'quiet' ? 2.5 : 3} tinted={pressed} />
	</button>
{/if}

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

	.quiet {
		margin: -10px -12px -6px 0;
		background: none;
		box-shadow: none;
		color: var(--ink-soft);
	}

	.pressed {
		color: var(--hero-text);
	}

	.icon-button:active:not(:disabled) {
		transform: translateY(var(--edge));
		box-shadow: inset 0 0 0 2px var(--line-strong);
	}

	.quiet:active:not(:disabled) {
		transform: scale(0.88);
		box-shadow: none;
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
