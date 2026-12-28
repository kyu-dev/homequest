<svelte:options namespace="svg" />

<script lang="ts">
	import { heart } from './geometry.ts';
	import type { Gaze, MascotMood } from './types.ts';

	let {
		mood,
		gaze,
		x = 200,
		y,
		gap,
		eye = [58, 74],
		pupil = [34, 48],
		mouth,
		ink = '#1D1533',
		lidInk = ink,
		cheek,
		cheekAt = [92, 52],
		brow = ink,
		stroke = 11
	}: {
		mood: MascotMood;
		gaze: Gaze;
		x?: number;
		y: number;
		gap: number;
		eye?: [number, number];
		pupil?: [number, number];
		mouth?: { x?: number; y: number; width: number; ink?: string };
		ink?: string;
		lidInk?: string;
		cheek?: string;
		cheekAt?: [number, number];
		brow?: string;
		stroke?: number;
	} = $props();

	const uid = $props.id();
	const [w, h] = $derived(eye);
	const [pw, ph] = $derived(pupil);
	const left = $derived(x - gap / 2);
	const right = $derived(x + gap / 2);
	const open = $derived(mood === 'happy' || mood === 'nudge' || mood === 'love');
	const travelX = $derived((w - pw) / 2 - 2);
	const travelY = $derived((h - ph) / 2 - 2);
	const lookX = $derived(gaze.x * travelX);
	const lookY = $derived(gaze.y * travelY);
	const mx = $derived(mouth?.x ?? x);
	const mouthInk = $derived(mouth?.ink ?? ink);
</script>

{#if cheek}
	<ellipse cx={x - cheekAt[0]} cy={y + cheekAt[1]} rx="19" ry="13" fill={cheek} />
	<ellipse cx={x + cheekAt[0]} cy={y + cheekAt[1]} rx="19" ry="13" fill={cheek} />
{/if}

{#snippet openEye(cx: number, side: 'left' | 'right')}
	<mask id="{uid}-{side}" maskUnits="userSpaceOnUse" x={cx - w} y={y - h} width={w * 2} height={h * 2}>
		<rect x={cx - w / 2} y={y - h / 2} width={w} height={h} rx={w / 2} fill="#fff" />
		{#if mood === 'happy' && side === 'left'}
			<ellipse {cx} cy={y + h * 0.75} rx={w * 0.74} ry={h * 0.35} fill="#000" />
		{:else if mood === 'nudge' && side === 'left'}
			<rect x={cx - w} y={y - h * 1.2} width={w * 2} height={h * 0.98} fill="#000" transform="rotate(9 {cx} {y})" />
		{/if}
	</mask>
	<g class="eye" style:transform-origin="{cx}px {y}px">
		<g mask="url(#{uid}-{side})">
			<rect x={cx - w} y={y - h} width={w * 2} height={h * 2} fill="#fff" />
			{#if mood === 'love'}
				<path d={heart(cx, y + 2, w * 0.4)} fill="#FF3D6E" />
				<ellipse
					cx={cx - w * 0.17}
					cy={y - h * 0.12}
					rx={w * 0.075}
					ry={w * 0.1}
					fill="#fff"
					transform="rotate(28 {cx - w * 0.17} {y - h * 0.12})"
				/>
			{:else}
				<g class="pupil" style:transform="translate({lookX}px, {lookY}px)">
					<rect x={cx - pw / 2} y={y - ph / 2} width={pw} height={ph} rx={pw / 2} fill={ink} />
					<circle cx={cx - pw * 0.2} cy={y - ph * 0.27} r={pw * 0.27} fill="#fff" />
					<circle cx={cx + pw * 0.2} cy={y + ph * 0.24} r={pw * 0.11} fill="#fff" opacity="0.85" />
				</g>
			{/if}
		</g>
	</g>
{/snippet}

{#if open}
	{@render openEye(left, 'left')}
	{@render openEye(right, 'right')}
{:else}
	{const lift = $derived(mood === 'cheer' ? -1 : 1)}
	{const base = $derived(y - lift * h * 0.12)}
	{#each [left, right] as cx (cx)}
		<path
			d="M{cx - w * 0.44} {base}Q{cx} {base + lift * h * 0.52} {cx + w * 0.44} {base}"
			fill="none"
			stroke={lidInk}
			stroke-width={stroke + 1}
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	{/each}
{/if}

{#if mood === 'nudge'}
	<path
		class="brow"
		d="M{right - w * 0.36} {y - h * 0.63}Q{right + w * 0.1} {y - h * 0.88} {right + w * 0.48} {y - h * 0.58}"
		fill="none"
		stroke={brow}
		stroke-width={stroke - 1}
		stroke-linecap="round"
	/>
{/if}

{#if mouth}
	{const mw = $derived(mouth.width)}
	{const my = $derived(mouth.y)}
	{#if mood === 'cheer' || mood === 'love'}
		<clipPath id="{uid}-mouth">
			<path
				d="M{mx - mw * 0.62} {my - 6}Q{mx} {my + 4} {mx + mw * 0.62} {my - 6}C{mx + mw * 0.62} {my + mw * 0.72} {mx -
				mw * 0.62} {my + mw * 0.72} {mx - mw * 0.62} {my - 6}Z"
			/>
		</clipPath>
		<path
			d="M{mx - mw * 0.62} {my - 6}Q{mx} {my + 4} {mx + mw * 0.62} {my - 6}C{mx + mw * 0.62} {my + mw * 0.72} {mx -
			mw * 0.62} {my + mw * 0.72} {mx - mw * 0.62} {my - 6}Z"
			fill={mouthInk}
			stroke={mouthInk}
			stroke-width="7"
			stroke-linejoin="round"
		/>
		<g clip-path="url(#{uid}-mouth)">
			<ellipse cx={mx} cy={my + mw * 0.5} rx={mw * 0.4} ry={mw * 0.26} fill="#FF6B81" />
		</g>
	{:else if mood === 'nudge'}
		<path
			d="M{mx - mw * 0.34} {my + 4}Q{mx + mw * 0.16} {my + 12} {mx + mw * 0.46} {my - 6}"
			fill="none"
			stroke={mouthInk}
			stroke-width={stroke}
			stroke-linecap="round"
		/>
	{:else if mood === 'sleep'}
		<path
			d="M{mx - mw * 0.2} {my + 2}Q{mx} {my + 12} {mx + mw * 0.2} {my + 2}"
			fill="none"
			stroke={mouthInk}
			stroke-width={stroke - 1}
			stroke-linecap="round"
		/>
	{:else}
		<path
			d="M{mx - mw * 0.6} {my - mw * 0.22}C{mx - mw * 0.5} {my + mw * 0.3} {mx + mw * 0.02} {my + mw * 0.4} {mx +
			mw * 0.46} {my + mw * 0.1}"
			fill="none"
			stroke={mouthInk}
			stroke-width={stroke}
			stroke-linecap="round"
		/>
	{/if}
{/if}
