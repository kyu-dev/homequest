<script lang="ts">
	import type { Snippet } from 'svelte';
	import Glyph from '../brand/icons/Glyph.svelte';
	import type { GlyphName } from '../brand/icons/glyphs.ts';
	import { createSwipeGesture } from './swipe-gesture.svelte.ts';

	type Side = { label: string; glyph: GlyphName; tone: 'calm' | 'sunny' };

	let {
		leading,
		trailing,
		disabled = false,
		onleading,
		ontrailing,
		onmenu,
		children
	}: {
		leading?: Side | undefined;
		trailing?: Side | undefined;
		disabled?: boolean;
		onleading?: () => void;
		ontrailing?: () => void;
		onmenu?: () => void;
		children: Snippet;
	} = $props();

	const gesture = createSwipeGesture(() => ({
		disabled,
		canSwipeRight: Boolean(leading),
		canSwipeLeft: Boolean(trailing),
		onleading,
		ontrailing,
		onmenu
	}));
</script>

<div class="swipe">
	{#if leading}
		<div class={['under', 'start', leading.tone]} style:opacity={gesture.offset > 0 ? 1 : 0} aria-hidden="true">
			<Glyph name={leading.glyph} size={24} weight={3} />
			<span>{leading.label}</span>
		</div>
	{/if}
	{#if trailing}
		<div class={['under', 'end', trailing.tone]} style:opacity={gesture.offset < 0 ? 1 : 0} aria-hidden="true">
			<span>{trailing.label}</span>
			<Glyph name={trailing.glyph} size={24} weight={3} />
		</div>
	{/if}
	<div
		class={['face', gesture.dragging && 'dragging']}
		style:transform={gesture.offset === 0 ? undefined : `translateX(${gesture.offset}px)`}
		role="presentation"
		onpointerdown={gesture.start}
		onpointermove={gesture.move}
		onpointerup={gesture.end}
		onpointercancel={gesture.cancel}
		onclickcapture={gesture.swallowClick}
		oncontextmenu={gesture.openMenu}
	>
		{@render children()}
	</div>
</div>

<style>
	.swipe {
		position: relative;
		border-radius: var(--radius-l);
	}

	.face {
		position: relative;
		touch-action: pan-y;
		-webkit-touch-callout: none;
		transition: transform 260ms var(--settle);
	}

	.face.dragging {
		--press-depth: 0px;

		transition: none;
		user-select: none;
	}

	.under {
		position: absolute;
		inset: 0 0 calc(-1 * var(--edge));
		display: flex;
		align-items: center;
		gap: 10px;
		padding-inline: 20px;
		border-radius: var(--radius-l);
		font: 800 0.9375rem/1 var(--type-display);
		transition: opacity 120ms ease-out;
	}

	.start {
		justify-content: flex-start;
	}

	.end {
		justify-content: flex-end;
	}

	.calm {
		background: var(--hero-soft);
		color: var(--hero-text);
	}

	.sunny {
		background: var(--spark-soft);
		color: var(--spark-text);
	}

	@media (prefers-reduced-motion: reduce) {
		.face {
			transition: none;
		}
	}
</style>
