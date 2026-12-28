<svelte:options namespace="svg" />

<script lang="ts">
	import Face from './Face.svelte';
	import Joint from './Joint.svelte';
	import Volume from './Volume.svelte';
	import { limb, type Curve } from './geometry.ts';
	import type { CharacterProps } from './types.ts';

	let { mood, gaze }: CharacterProps = $props();

	const uid = $props.id();
	const skin = `url(#${uid}-skin)`;
	const tilt = { happy: 0, cheer: 0, nudge: -3, love: 2, sleep: 3 } as const;

	const raised: Curve = [
		[124, 270],
		[64, 288],
		[30, 244],
		[44, 186]
	];
	const lowered: Curve = [
		[124, 280],
		[66, 304],
		[30, 276],
		[42, 226]
	];
	const hugging: Curve = [
		[118, 306],
		[72, 338],
		[38, 322],
		[58, 294]
	];
	const resting = $derived(mood === 'love' || mood === 'sleep');

	const body =
		'M200 28C268 28 314 80 312 152C311 194 297 220 292 246C288 266 296 288 310 306C322 321 337 329 351 327C367 325 379 336 377 351C374 370 349 377 325 372C301 367 284 352 274 335C271 330 265 331 265 337C265 344 269 347 275 348C289 350 294 362 287 371C277 383 250 380 236 366C222 352 215 336 210 320C207 311 204 308 200 308C196 308 193 311 190 320C185 336 178 352 164 366C150 380 123 383 113 371C106 362 111 350 125 348C131 347 135 344 135 337C135 331 129 330 126 335C116 352 99 367 75 372C51 377 26 370 23 351C21 336 33 325 49 327C63 329 78 321 90 306C104 288 112 266 108 246C103 220 89 194 88 152C86 80 132 28 200 28Z';
	const glove =
		'M-24 4C-26 -8 -32 -16 -41 -27C-52 -40 -53 -52 -44 -57C-35 -62 -29 -54 -24 -46L-27 -76C-28 -92 -7 -94 -5 -78L-3 -62L-3 -86C-3 -102 18 -102 18 -86L17 -61L22 -76C27 -91 45 -85 41 -70L32 -36C29 -20 25 -8 24 4Z';
</script>

<defs>
	<linearGradient id="{uid}-skin" gradientUnits="userSpaceOnUse" x1="200" y1="28" x2="200" y2="370">
		<stop offset="0" stop-color="#7CCBFF" />
		<stop offset="1" stop-color="#1F78F0" />
	</linearGradient>
	<linearGradient id="{uid}-back" gradientUnits="userSpaceOnUse" x1="200" y1="270" x2="200" y2="350">
		<stop offset="0" stop-color="#1A5FCB" />
		<stop offset="1" stop-color="#114596" />
	</linearGradient>
	<linearGradient id="{uid}-glove" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#FFE65C" />
		<stop offset="1" stop-color="#FFB81F" />
	</linearGradient>
</defs>

{#snippet backLeg()}
	<Volume
		d={limb(
			[
				[134, 286],
				[96, 322],
				[62, 338],
				[34, 316]
			],
			48,
			26
		)}
		fill="url(#{uid}-back)"
		rim={0.25}
	/>
{/snippet}
{@render backLeg()}
<g transform="matrix(-1 0 0 1 400 0)">{@render backLeg()}</g>

{#snippet hand(side: 1 | -1)}
	<Volume d={glove} fill="url(#{uid}-glove)" shade="#F29A0B" shift={[-5 * side, -5]} rim={0.95} rimWidth={5} />
	<Volume
		d="M-26 -4H26A10 10 0 0 1 26 18H-26A10 10 0 0 1 -26 -4Z"
		fill="#FFD433"
		shade="#F29A0B"
		shift={[0, -7]}
		rim={0.9}
		rimWidth={4}
	/>
{/snippet}
{#snippet arm(curve: Curve, side: 1 | -1)}
	<Volume d={limb(curve, 54, 32)} fill={skin} shade="#1558C4" shift={[-5 * side, -8]} rim={0.7} rimWidth={6} />
	<g transform="translate({curve[3][0] + 1} {curve[3][1] - 10}) rotate(-8)">{@render hand(side)}</g>
{/snippet}
{#if !resting}
	<Joint at={[122, 270]} motion="sway-soft">{@render arm(mood === 'cheer' ? raised : lowered, 1)}</Joint>
	<g transform="matrix(-1 0 0 1 400 0)">
		<Joint at={[122, 270]} motion={mood === 'nudge' ? 'wave-soft' : 'sway-soft'}>{@render arm(raised, -1)}</Joint>
	</g>
{/if}

<Joint at={[200, 372]} rotate={tilt[mood]}>
	<g class="bob">
		<Volume d={body} fill={skin} shade="#1558C4" shift={[-5, -10]} rim={1} rimWidth={9}>
			<ellipse cx="252" cy="76" rx="19" ry="13" fill="#C4E8FF" transform="rotate(30 252 76)" />
			<ellipse cx="280" cy="106" rx="9" ry="7" fill="#C4E8FF" transform="rotate(44 280 106)" />
		</Volume>
		<Face
			{mood}
			{gaze}
			y={176}
			gap={96}
			eye={[76, 92]}
			pupil={[50, 66]}
			mouth={{ y: 246, width: 60 }}
			ink="#0B1B45"
			cheek="#FF8FA6"
			cheekAt={[94, 54]}
			stroke={12}
		/>
	</g>
</Joint>

{#if resting}
	{#each [1, -1] as const as side (side)}
		<g transform="matrix({side} 0 0 1 {side === 1 ? 0 : 400} 0)">
			<Volume d={limb(hugging, 50, 32)} fill={skin} shade="#1558C4" shift={[-5 * side, -8]} rim={0.6} rimWidth={6} />
			<g transform="translate(66 288) rotate(24) scale(0.84)">{@render hand(side)}</g>
		</g>
	{/each}
{/if}
