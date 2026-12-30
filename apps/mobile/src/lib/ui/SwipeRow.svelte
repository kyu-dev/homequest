<script lang="ts">
	import type { Snippet } from 'svelte';
	import Glyph from '../brand/icons/Glyph.svelte';
	import type { GlyphName } from '../brand/icons/glyphs.ts';
	import { SwipeGesture } from './swipe-gesture.ts';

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

	let face: HTMLDivElement;
	let offset = $state(0);
	let dragging = $state(false);

	const gesture = new SwipeGesture({
		canSwipeRight: () => Boolean(leading),
		canSwipeLeft: () => Boolean(trailing),
		isDisabled: () => disabled,
		capturePointer: (pointerId) => face.setPointerCapture(pointerId),
		leadingAction: () => onleading,
		trailingAction: () => ontrailing,
		menuAction: () => onmenu
	});

	function draw() {
		offset = gesture.offset;
		dragging = gesture.dragging;
	}
</script>

<div class="swipe">
	{#if leading}
		<div class={['under', 'start', leading.tone]} style:opacity={offset > 0 ? 1 : 0} aria-hidden="true">
			<Glyph name={leading.glyph} size={24} weight={3} />
			<span>{leading.label}</span>
		</div>
	{/if}
	{#if trailing}
		<div class={['under', 'end', trailing.tone]} style:opacity={offset < 0 ? 1 : 0} aria-hidden="true">
			<span>{trailing.label}</span>
			<Glyph name={trailing.glyph} size={24} weight={3} />
		</div>
	{/if}
	<div
		bind:this={face}
		class={['face', dragging && 'dragging']}
		style:transform={offset === 0 ? undefined : `translateX(${offset}px)`}
		role="presentation"
		onpointerdown={(event) => {
			gesture.start(event);
			draw();
		}}
		onpointermove={(event) => {
			gesture.move(event);
			draw();
		}}
		onpointerup={() => {
			gesture.end();
			draw();
		}}
		onpointercancel={() => {
			gesture.cancel();
			draw();
		}}
		onclickcapture={(event) => gesture.swallowClick(event)}
		oncontextmenu={(event) => gesture.openMenu(event)}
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
		transition: none;
		user-select: none;
	}

	.under {
		position: absolute;
		inset: 0;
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
