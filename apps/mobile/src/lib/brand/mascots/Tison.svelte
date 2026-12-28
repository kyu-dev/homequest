<svelte:options namespace="svg" />

<script lang="ts">
	import Face from './Face.svelte';
	import Joint from './Joint.svelte';
	import Volume from './Volume.svelte';
	import { ellipse, heart, limb, type Curve } from './geometry.ts';
	import type { CharacterProps } from './types.ts';

	let { mood, gaze }: CharacterProps = $props();

	const uid = $props.id();
	const skin = `url(#${uid}-skin)`;
	const tilt = { happy: 3, cheer: 0, nudge: -6, love: 5, sleep: 7 } as const;

	const rest: Curve = [
		[148, 298],
		[124, 302],
		[106, 314],
		[96, 330]
	];
	const raised: Curve = [
		[146, 306],
		[88, 322],
		[34, 290],
		[30, 226]
	];
	const folded: Curve = [
		[136, 290],
		[112, 320],
		[140, 344],
		[174, 322]
	];
	const leftArm = $derived(mood === 'cheer' ? raised : rest);
	const rightArm = $derived(mood === 'cheer' || mood === 'nudge' ? raised : rest);

	const head =
		'M200 50C268 50 316 84 324 136C328 160 344 172 344 202C344 248 280 278 200 278C120 278 56 248 56 202C56 172 72 160 76 136C84 84 132 50 200 50Z';
	const body =
		'M200 236C254 236 278 272 278 314C278 350 250 368 200 368C150 368 122 350 122 314C122 272 146 236 200 236Z';
	const wing =
		'M150 262C112 222 60 198 6 194C21 213 25 232 20 253C38 248 53 256 60 271C76 266 91 274 99 289C114 284 134 288 150 300Z';
	const flame =
		'M200 84C158 84 138 62 142 36C145 20 154 12 158 0C168 6 175 16 177 28C184 10 196 -6 218 -16C214 4 223 14 233 24C238 20 241 13 241 5C257 20 264 36 259 53C254 72 232 84 200 84Z';
	const ember =
		'M202 84C178 84 167 68 171 50C173 39 181 33 184 24C191 29 194 35 195 42C200 31 207 24 215 19C215 31 229 38 231 55C233 73 221 84 202 84Z';
</script>

<defs>
	<linearGradient id="{uid}-skin" gradientUnits="userSpaceOnUse" x1="200" y1="50" x2="200" y2="280">
		<stop offset="0" stop-color="#45E6B8" />
		<stop offset="1" stop-color="#10B592" />
	</linearGradient>
	<linearGradient id="{uid}-torso" gradientUnits="userSpaceOnUse" x1="200" y1="250" x2="200" y2="370">
		<stop offset="0" stop-color="#17BE9A" />
		<stop offset="1" stop-color="#0A9F82" />
	</linearGradient>
	<linearGradient id="{uid}-wing" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#FFA73D" />
		<stop offset="1" stop-color="#F9682C" />
	</linearGradient>
	<linearGradient id="{uid}-flame" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#FF4F38" />
		<stop offset="1" stop-color="#FF9A2E" />
	</linearGradient>
	<linearGradient id="{uid}-ember" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#FFC22E" />
		<stop offset="1" stop-color="#FFEB94" />
	</linearGradient>
	<linearGradient id="{uid}-cream" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#FFF6DC" />
		<stop offset="1" stop-color="#FFDFA3" />
	</linearGradient>
</defs>

{#snippet wingShape()}
	<Joint at={[122, 290]} motion="flap">
		<Volume d={wing} fill="url(#{uid}-wing)" shade="#E14F20" shift={[5, -8]} rim={0.8} rimWidth={6} />
	</Joint>
{/snippet}
{@render wingShape()}
<g transform="matrix(-1 0 0 1 400 0)">{@render wingShape()}</g>

<Joint at={[250, 350]} motion="sway">
	<Volume
		d={limb(
			[
				[244, 340],
				[300, 376],
				[356, 384],
				[370, 336]
			],
			50,
			18
		)}
		fill="url(#{uid}-torso)"
		shade="#077563"
		shift={[-4, -9]}
		rim={0.35}
	/>
	<g transform="rotate(10 372 318)">
		<Volume d={heart(372, 316, 27)} fill="url(#{uid}-flame)" shade="#E8402F" shift={[-4, -5]} rim={0.85} rimWidth={5} />
	</g>
</Joint>

{#snippet arm(curve: Curve, side: 1 | -1)}
	<Volume
		d={limb(curve, 30, 40)}
		fill="url(#{uid}-torso)"
		shade="#077563"
		shift={[-4 * side, -8]}
		rim={0.45}
		rimWidth={5}
	/>
{/snippet}
{#if mood !== 'love'}
	{@render arm(leftArm, 1)}
	<g transform="matrix(-1 0 0 1 400 0)">
		<Joint at={[142, 304]} motion={mood === 'nudge' ? 'wave' : undefined}>{@render arm(rightArm, -1)}</Joint>
	</g>
{/if}

<Volume d={body} fill="url(#{uid}-torso)" shade="#077563" shift={[-6, -8]} rim={0}>
	<clipPath id="{uid}-belly"><ellipse cx="200" cy="310" rx="51" ry="54" /></clipPath>
	<ellipse cx="200" cy="310" rx="51" ry="54" fill="url(#{uid}-cream)" />
	<path
		d="M140 311Q200 325 260 311M140 336Q200 350 260 336"
		stroke="#F3C06C"
		stroke-width="5"
		fill="none"
		clip-path="url(#{uid}-belly)"
	/>
	<path d="M100 200H300V278Q200 312 100 278Z" fill="#088A72" />
	<path d="M100 200H300V278Q200 312 100 278Z" fill="#E9B56A" clip-path="url(#{uid}-belly)" />
</Volume>
<Volume d={ellipse(158, 364, 34, 17)} fill="url(#{uid}-skin)" shade="#077563" shift={[0, -6]} rim={0} />
<Volume d={ellipse(242, 364, 34, 17)} fill="url(#{uid}-skin)" shade="#077563" shift={[0, -6]} rim={0} />

{#if mood === 'love'}
	{@render arm(folded, 1)}
	<g transform="matrix(-1 0 0 1 400 0)">{@render arm(folded, -1)}</g>
{/if}

<Joint at={[200, 270]} rotate={tilt[mood]}>
	<g class="bob">
		<g transform="translate(0 6)">
			<Joint at={[200, 84]} motion="flicker">
				<Volume d={flame} fill="url(#{uid}-flame)" rim={0.75} rimWidth={6} />
				<path d={ember} fill="url(#{uid}-ember)" />
			</Joint>
		</g>

		{#each [1, -1] as side (side)}
			<g transform="matrix({side} 0 0 1 {side === 1 ? 0 : 400} 0)">
				<Volume
					d={limb(
						[
							[122, 92],
							[98, 82],
							[84, 62],
							[88, 34]
						],
						46,
						15
					)}
					fill="url(#{uid}-cream)"
					shade="#F2B865"
					shift={[-5 * side, -5]}
					rim={0}
				/>
			</g>
		{/each}

		<Volume d={head} fill={skin} shade="#0A9F82" shift={[-7, -12]} rim={0.9} rimWidth={8}>
			<ellipse cx="262" cy="80" rx="15" ry="9" fill="#0A9F82" opacity="0.4" transform="rotate(28 262 80)" />
			<ellipse cx="288" cy="102" rx="8" ry="6" fill="#0A9F82" opacity="0.4" transform="rotate(40 288 102)" />
		</Volume>

		<ellipse cx="183" cy="199" rx="6.5" ry="5" fill="#077563" />
		<ellipse cx="217" cy="199" rx="6.5" ry="5" fill="#077563" />
		<Face
			{mood}
			{gaze}
			y={138}
			gap={88}
			eye={[72, 86]}
			pupil={[46, 60]}
			mouth={{ y: 226, width: 78 }}
			ink="#0D2B2A"
			cheek="#FF8F78"
			cheekAt={[108, 72]}
			stroke={12}
		/>
	</g>
</Joint>
