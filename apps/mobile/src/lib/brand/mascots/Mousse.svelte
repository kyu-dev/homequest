<svelte:options namespace="svg" />

<script lang="ts">
	import Face from './Face.svelte';
	import Joint from './Joint.svelte';
	import Volume from './Volume.svelte';
	import { ellipse, limb, type Curve } from './geometry.ts';
	import type { CharacterProps } from './types.ts';

	let { mood, gaze }: CharacterProps = $props();

	const uid = $props.id();
	const tilt = { happy: -3, cheer: 0, nudge: 5, love: -5, sleep: -7 } as const;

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
		'M200 70C272 70 322 102 334 154C338 170 352 184 370 194C360 208 348 213 336 216C316 256 266 280 200 280C134 280 84 256 64 216C52 213 40 208 30 194C48 184 62 170 66 154C78 102 128 70 200 70Z';
	const body =
		'M200 240C254 240 278 276 278 316C278 351 250 368 200 368C150 368 122 351 122 316C122 276 146 240 200 240Z';
	const ear = 'M74 134C52 92 48 56 64 42C80 30 124 48 150 82Z';
	const innerEar = 'M92 112C78 86 74 66 81 60C90 54 114 66 128 84Z';
	const mask =
		'M200 172C186 146 146 122 106 138C72 152 58 188 72 208C88 230 134 224 162 202C178 190 188 184 200 184C212 184 222 190 238 202C266 224 312 230 328 208C342 188 328 152 294 138C254 122 214 146 200 172Z';
	const halo =
		'M200 152C184 118 142 98 100 116C60 132 38 180 56 214C76 250 142 240 170 216C184 204 192 200 200 200C208 200 216 204 230 216C258 240 324 250 344 214C362 180 340 132 300 116C258 98 216 118 200 152Z';
	const tail = limb(
		[
			[256, 346],
			[336, 384],
			[398, 322],
			[352, 246]
		],
		46,
		66
	);
</script>

<defs>
	<linearGradient id="{uid}-skin" gradientUnits="userSpaceOnUse" x1="200" y1="70" x2="200" y2="282">
		<stop offset="0" stop-color="#A794FF" />
		<stop offset="1" stop-color="#6E52F4" />
	</linearGradient>
	<linearGradient id="{uid}-torso" gradientUnits="userSpaceOnUse" x1="200" y1="250" x2="200" y2="370">
		<stop offset="0" stop-color="#7A60F6" />
		<stop offset="1" stop-color="#5A3FDB" />
	</linearGradient>
	<linearGradient id="{uid}-tail" gradientUnits="userSpaceOnUse" x1="330" y1="220" x2="330" y2="380">
		<stop offset="0" stop-color="#9681FF" />
		<stop offset="1" stop-color="#5F44E4" />
	</linearGradient>
	<linearGradient id="{uid}-mask" gradientUnits="userSpaceOnUse" x1="200" y1="130" x2="200" y2="222">
		<stop offset="0" stop-color="#412C9C" />
		<stop offset="1" stop-color="#28186B" />
	</linearGradient>
	<linearGradient id="{uid}-cream" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#FFFFFF" />
		<stop offset="1" stop-color="#E6DEFF" />
	</linearGradient>
	<linearGradient id="{uid}-foam" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#FFFFFF" />
		<stop offset="1" stop-color="#D3F1FF" />
	</linearGradient>
</defs>

<Joint at={[256, 346]} motion="sway">
	<Volume d={tail} fill="url(#{uid}-tail)" shade="#4A31C4" shift={[-9, -9]} rim={0.6}>
		<g fill="none" stroke="#33208A" stroke-width="24">
			<path d="M292 320Q318 352 312 404" />
			<path d="M326 312Q364 330 386 366" />
			<path d="M326 280Q368 280 410 300" />
		</g>
		<ellipse cx="352" cy="222" rx="58" ry="32" fill="#33208A" />
	</Volume>
</Joint>

{#snippet arm(curve: Curve, side: 1 | -1)}
	<Volume d={limb(curve, 30, 40)} fill="#412C9C" shade="#28186B" shift={[-4 * side, -8]} rim={0.45} rimWidth={5} />
{/snippet}
{#if mood !== 'love'}
	{@render arm(leftArm, 1)}
	<g transform="matrix(-1 0 0 1 400 0)">
		<Joint at={[142, 304]} motion={mood === 'nudge' ? 'wave' : undefined}>{@render arm(rightArm, -1)}</Joint>
	</g>
{/if}

<Volume d={body} fill="url(#{uid}-torso)" shade="#4A31C4" shift={[-6, -8]} rim={0}>
	<ellipse cx="200" cy="310" rx="51" ry="54" fill="url(#{uid}-cream)" />
	<path d="M100 200H300V280Q200 314 100 280Z" fill="#4731BD" />
	<clipPath id="{uid}-belly"><ellipse cx="200" cy="310" rx="51" ry="54" /></clipPath>
	<path d="M100 200H300V280Q200 314 100 280Z" fill="#BDB0F5" clip-path="url(#{uid}-belly)" />
</Volume>
<Volume d={ellipse(158, 364, 34, 17)} fill="#412C9C" shade="#28186B" shift={[0, -6]} rim={0.35} rimWidth={5} />
<Volume d={ellipse(242, 364, 34, 17)} fill="#412C9C" shade="#28186B" shift={[0, -6]} rim={0.35} rimWidth={5} />

{#if mood === 'love'}
	{@render arm(folded, 1)}
	<g transform="matrix(-1 0 0 1 400 0)">{@render arm(folded, -1)}</g>
{/if}

<Joint at={[200, 272]} rotate={tilt[mood]}>
	<g class="bob">
		{#each [1, -1] as side (side)}
			<g transform="matrix({side} 0 0 1 {side === 1 ? 0 : 400} 0)">
				<Volume d={ear} fill="url(#{uid}-skin)" rim={0.85} rimWidth={7}><path d={innerEar} fill="#412C9C" /></Volume>
			</g>
		{/each}

		<Volume d={head} fill="url(#{uid}-skin)" shade="#5A3FDB" shift={[-6, -11]} rim={0.9} rimWidth={8}>
			<path d={halo} fill="url(#{uid}-cream)" transform="translate(200 176) scale(0.945 0.97) translate(-200 -176)" />
			<ellipse cx="200" cy="244" rx="62" ry="50" fill="url(#{uid}-cream)" />
			<path d={mask} fill="url(#{uid}-mask)" transform="translate(200 176) scale(0.96 1) translate(-200 -176)" />
		</Volume>

		<Joint at={[200, 92]} motion="flicker-slow">
			<path
				d="M146 84C126 84 119 62 136 53C131 29 160 17 174 31C184 3 226 1 236 29C257 17 281 36 271 55C288 67 278 88 259 86C240 98 168 98 146 84Z"
				fill="url(#{uid}-foam)"
			/>
			<path
				d="M146 84C168 98 240 98 259 86C278 88 288 67 271 55C274 72 252 77 240 67C226 84 190 82 181 67C167 79 143 74 136 53C119 62 126 84 146 84Z"
				fill="#A5DCFB"
			/>
			<circle cx="186" cy="38" r="7" fill="#fff" />
			<circle cx="292" cy="28" r="11" fill="#EAF8FF" stroke="#A5DCFB" stroke-width="5" />
			<circle cx="310" cy="54" r="5.5" fill="#A5DCFB" />
		</Joint>

		<path
			d="M200 200C216 200 227 205 227 214C227 225 211 236 200 236C189 236 173 225 173 214C173 205 184 200 200 200Z"
			fill="#1F1250"
		/>
		<ellipse cx="192" cy="209" rx="8" ry="4.5" fill="#fff" opacity="0.75" />
		<Face
			{mood}
			{gaze}
			y={170}
			gap={114}
			eye={[66, 74]}
			pupil={[42, 54]}
			mouth={{ y: 250, width: 48 }}
			ink="#1F1250"
			lidInk="#fff"
			brow="#412C9C"
			stroke={10}
		/>
	</g>
</Joint>
