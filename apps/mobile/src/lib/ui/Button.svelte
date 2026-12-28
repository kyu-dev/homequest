<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes, MouseEventHandler } from 'svelte/elements';
	import Glyph from '../brand/icons/Glyph.svelte';
	import type { GlyphName } from '../brand/icons/glyphs.ts';

	let {
		variant = 'primary',
		size = 'm',
		type = 'button',
		glyph,
		href,
		block = false,
		disabled = false,
		loading = false,
		onclick,
		children,
		...rest
	}: {
		variant?: 'primary' | 'secondary' | 'spark' | 'danger' | 'ghost';
		size?: 's' | 'm' | 'l';
		type?: 'button' | 'submit';
		glyph?: GlyphName | undefined;
		href?: string;
		block?: boolean;
		disabled?: boolean;
		loading?: boolean;
		onclick?: MouseEventHandler<HTMLElement> | undefined;
		children: Snippet;
	} & Pick<HTMLButtonAttributes, 'name' | 'value' | 'formaction' | 'formnovalidate' | 'form'> = $props();

	const classes = $derived(['button', variant, size, block && 'block', loading && 'loading']);
</script>

{#snippet content()}
	<span class="content">
		{#if glyph}<Glyph name={glyph} size={size === 's' ? 18 : 22} weight={3} />{/if}
		{@render children()}
	</span>
	{#if loading}
		<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
	{/if}
{/snippet}

{#if href}
	<a {href} class={classes} {onclick}>{@render content()}</a>
{:else}
	<button {type} class={classes} disabled={disabled || loading} aria-busy={loading} {onclick} {...rest}>
		{@render content()}
	</button>
{/if}

<style>
	.button {
		--face: var(--hero-500);
		--side: var(--hero-600);
		--label: var(--on-hero);
		--gloss: rgb(255 255 255 / 0.36);

		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 50px;
		margin: 0 0 var(--edge);
		padding: 0 24px;
		border: 0;
		border-radius: var(--radius-m);
		background: var(--face);
		box-shadow:
			inset 0 2px 0 var(--gloss),
			0 var(--edge) 0 var(--side);
		color: var(--label);
		font: 800 1.0625rem/1 var(--type-display);
		letter-spacing: 0.005em;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 90ms ease-out,
			box-shadow 90ms ease-out,
			filter 140ms ease-out;
	}

	.content {
		display: inline-flex;
		align-items: center;
		gap: 9px;
	}

	.s {
		min-height: 40px;
		padding: 0 16px;
		border-radius: 14px;
		font-size: 0.9375rem;
	}

	.l {
		min-height: 58px;
		padding: 0 30px;
		border-radius: 20px;
		font-size: 1.1875rem;
	}

	.block {
		display: flex;
		width: 100%;
	}

	.secondary {
		--face: var(--surface);
		--side: var(--line-strong);
		--label: var(--ink);

		box-shadow:
			inset 0 0 0 2px var(--line),
			0 var(--edge) 0 var(--side);
	}

	.spark {
		--face: var(--spark);
		--side: var(--spark-edge);
		--label: var(--on-spark);
		--gloss: rgb(255 255 255 / 0.6);
	}

	.danger {
		--face: var(--alert);
		--side: var(--alert-edge);
		--label: #fff;
	}

	.ghost {
		--face: transparent;
		--side: transparent;
		--gloss: transparent;
		--label: var(--hero-text);
	}

	@media (hover: hover) {
		.button:hover:not(:disabled) {
			filter: brightness(1.05);
		}

		.ghost:hover:not(:disabled) {
			background: var(--hero-soft);
			filter: none;
		}
	}

	.button:active:not(:disabled) {
		transform: translateY(var(--edge));
		box-shadow:
			inset 0 2px 0 var(--gloss),
			0 0 0 var(--side);
	}

	.secondary:active:not(:disabled) {
		box-shadow:
			inset 0 0 0 2px var(--line-strong),
			0 0 0 var(--side);
	}

	.button:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 4px;
	}

	.button:disabled {
		cursor: not-allowed;
	}

	.button:disabled:not(.loading) {
		--face: var(--sunken);
		--side: var(--line);
		--label: var(--ink-soft);
		--gloss: transparent;
	}

	.loading .content {
		opacity: 0;
	}

	.dots {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
	}

	.dots i {
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: currentColor;
		animation: hop 0.9s ease-in-out infinite;
	}

	.dots i:nth-child(2) {
		animation-delay: 0.12s;
	}

	.dots i:nth-child(3) {
		animation-delay: 0.24s;
	}

	@keyframes hop {
		0%,
		60%,
		100% {
			transform: translateY(3px);
			opacity: 0.6;
		}
		30% {
			transform: translateY(-5px);
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dots i {
			animation: none;
		}
	}
</style>
