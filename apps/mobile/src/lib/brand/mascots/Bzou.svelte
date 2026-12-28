<svelte:options namespace="svg" />

<script lang="ts">
	import Face from './Face.svelte';
	import Joint from './Joint.svelte';
	import Volume from './Volume.svelte';
	import { ellipse, heart, limb, type Curve } from './geometry.ts';
	import type { CharacterProps } from './types.ts';

	let { mood, gaze }: CharacterProps = $props();

	const uid = $props.id();
	const tilt = { happy: 3, cheer: 0, nudge: -5, love: 4, sleep: 6 } as const;

	const rest: Curve = [
		[92, 262],
		[68, 266],
		[52, 278],
		[44, 296]
	];
	const raised: Curve = [
		[96, 266],
		[48, 272],
		[18, 246],
		[20, 194]
	];
	const onCheek: Curve = [
		[84, 292],
		[52, 280],
		[58, 242],
		[92, 236]
	];
	const leftArm = $derived(mood === 'cheer' ? raised : rest);
	const rightArm = $derived(mood === 'cheer' || mood === 'nudge' ? raised : rest);

	const body = 'M200 72C284 72 334 130 334 208C334 292 282 354 200 354C118 354 66 292 66 208C66 130 116 72 200 72Z';
	const bands = 'M40 242Q200 292 360 242V278Q200 328 40 278ZM40 296Q200 350 360 296V400H40Z';
	const upperWing = 'M96 214C40 206 -8 162 0 114C8 72 66 68 98 108C120 136 120 186 96 214Z';
	const lowerWing = 'M94 222C62 252 20 256 8 230C-2 206 28 188 62 194C82 198 94 208 94 222Z';
</script>

<defs>
	<linearGradient id="{uid}-skin" gradientUnits="userSpaceOnUse" x1="200" y1="72" x2="200" y2="354">
		<stop offset="0" stop-color="#FFE14F" />
		<stop offset="1" stop-color="#FFAB14" />
	</linearGradient>
	<linearGradient id="{uid}-wing" x1="0" y1="0" x2="0.4" y2="1">
		<stop offset="0" stop-color="#E6F6FF" />
		<stop offset="1" stop-color="#9FD6FF" />
	</linearGradient>
	<linearGradient id="{uid}-plum" gradientUnits="userSpaceOnUse" x1="200" y1="250" x2="200" y2="370">
		<stop offset="0" stop-color="#7C4574" />
		<stop offset="1" stop-color="#4A2449" />
	</linearGradient>
</defs>

<Volume d={ellipse(164, 360, 26, 19)} fill="#64345F" shade="#4A2449" shift={[0, -6]} rim={0} />
<Volume d={ellipse(236, 360, 26, 19)} fill="#64345F" shade="#4A2449" shift={[0, -6]} rim={0} />

<Joint at={[200, 340]} rotate={tilt[mood]}>
	<g class="bob">
		{#snippet wings()}
			<Joint at={[98, 212]} motion="flap">
				<Volume d={lowerWing} fill="url(#{uid}-wing)" shade="#7FC2F5" shift={[-5, -7]} rim={0.95} />
				<Volume d={upperWing} fill="url(#{uid}-wing)" shade="#7FC2F5" shift={[-7, -9]} rim={0.95} />
			</Joint>
		{/snippet}
		{@render wings()}
		<g transform="matrix(-1 0 0 1 400 0)">{@render wings()}</g>

		{#snippet arm(curve: Curve)}
			<Volume d={limb(curve, 26, 34)} fill="url(#{uid}-plum)" rim={0.35} rimWidth={5} />
		{/snippet}
		{#if mood !== 'love'}
			{@render arm(leftArm)}
			<g transform="matrix(-1 0 0 1 400 0)">
				<Joint at={[88, 266]} motion={mood === 'nudge' ? 'wave' : undefined}>{@render arm(rightArm)}</Joint>
			</g>
		{/if}

		{#each [1, -1] as side (side)}
			<g transform="matrix({side} 0 0 1 {side === 1 ? 0 : 400} 0)">
				<Joint at={[168, 84]} motion="twitch">
					<path
						d="M168 88C162 54 144 36 118 32"
						fill="none"
						stroke="#6E3C67"
						stroke-width="12"
						stroke-linecap="round"
					/>
					<g transform="rotate(-24 104 28)">
						<Volume
							d={heart(104, 26, 25)}
							fill="#FF5C7A"
							shade="#E23A62"
							shift={[-4 * side, -5]}
							rim={0.85}
							rimWidth={5}
						/>
					</g>
				</Joint>
			</g>
		{/each}

		<clipPath id="{uid}-bands"><path d={bands} /></clipPath>
		<path d={body} fill="#4A2449" stroke="#4A2449" stroke-width="2" clip-path="url(#{uid}-bands)" />
		<Volume d={body} fill="url(#{uid}-skin)" shade="#F28C00" shift={[-10, -13]} rim={1} rimWidth={9}>
			<path d={bands} fill="url(#{uid}-plum)" />
		</Volume>

		<path d={body} fill="none" stroke="#5C2F58" stroke-width="2.5" clip-path="url(#{uid}-bands)" />

		<Face
			{mood}
			{gaze}
			y={160}
			gap={96}
			eye={[76, 92]}
			pupil={[50, 66]}
			mouth={{ y: 228, width: 64 }}
			ink="#34163A"
			cheek="#FF8A6B"
			cheekAt={[104, 52]}
			stroke={12}
		/>
		{#if mood === 'love'}
			{@render arm(onCheek)}
			<g transform="matrix(-1 0 0 1 400 0)">{@render arm(onCheek)}</g>
		{/if}
	</g>
</Joint>
