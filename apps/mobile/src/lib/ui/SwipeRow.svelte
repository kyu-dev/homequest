<script lang="ts">
	import type { Snippet } from 'svelte';
	import Glyph from '../brand/icons/Glyph.svelte';
	import type { GlyphName } from '../brand/icons/glyphs.ts';
	import { decideAxis, LONG_PRESS_MS, pull, settle, type Axis } from './swipe.ts';

	type Side = { label: string; glyph: GlyphName; tone: 'calm' | 'sunny' };

	const CLICK_GUARD_MS = 400;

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
	let origin: { x: number; y: number } | null = null;
	let axis: Axis = 'undecided';
	let pressTimer: ReturnType<typeof setTimeout> | undefined;
	let swipedAt = -Infinity;
	let suppressNextClick = false;
	let suppressTimer: ReturnType<typeof setTimeout> | undefined;

	function releaseLongPress() {
		clearTimeout(suppressTimer);
		if (suppressNextClick) suppressTimer = setTimeout(() => (suppressNextClick = false), CLICK_GUARD_MS);
	}

	function reset() {
		clearTimeout(pressTimer);
		origin = null;
		axis = 'undecided';
		dragging = false;
		offset = 0;
	}

	function start(event: PointerEvent) {
		if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
		origin = { x: event.clientX, y: event.clientY };
		axis = 'undecided';
		suppressNextClick = false;
		clearTimeout(suppressTimer);
		clearTimeout(pressTimer);
		if (onmenu)
			pressTimer = setTimeout(() => {
				if (axis !== 'undecided') return;
				origin = null;
				suppressNextClick = true;
				onmenu();
			}, LONG_PRESS_MS);
	}

	function move(event: PointerEvent) {
		if (!origin) return;
		const dx = event.clientX - origin.x;
		if (axis === 'undecided') {
			axis = decideAxis(dx, event.clientY - origin.y);
			if (axis === 'vertical') return reset();
			if (axis === 'horizontal') {
				clearTimeout(pressTimer);
				dragging = true;
				face.setPointerCapture(event.pointerId);
			}
		}
		if (axis === 'horizontal') offset = pull(dx, Boolean(leading), Boolean(trailing));
	}

	function end() {
		clearTimeout(pressTimer);
		const action = axis === 'horizontal' ? settle(offset) : null;
		if (axis === 'horizontal') swipedAt = performance.now();
		reset();
		releaseLongPress();
		if (action === 'leading') onleading?.();
		if (action === 'trailing') ontrailing?.();
	}

	function swallowClickAfterGesture(event: MouseEvent) {
		const afterSwipe = performance.now() - swipedAt <= CLICK_GUARD_MS;
		if (!afterSwipe && !suppressNextClick) return;
		suppressNextClick = false;
		event.preventDefault();
		event.stopPropagation();
	}

	function openMenu(event: Event) {
		if (!onmenu) return;
		event.preventDefault();
		onmenu();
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
		onpointerdown={start}
		onpointermove={move}
		onpointerup={end}
		onpointercancel={() => {
			reset();
			releaseLongPress();
		}}
		onclickcapture={swallowClickAfterGesture}
		oncontextmenu={openMenu}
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
