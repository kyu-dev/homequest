<svelte:options namespace="svg" />

<script lang="ts">
	import Face from './Face.svelte';
	import Joint from './Joint.svelte';
	import Volume from './Volume.svelte';
	import { limb } from './geometry.ts';
	import type { CharacterProps } from './types.ts';

	let { mood, gaze }: CharacterProps = $props();

	const uid = $props.id();
	const arms = { happy: [0, 0], cheer: [104, -104], nudge: [0, -98], love: [-10, 10], sleep: [-6, 6] } as const;
	const tilt = { happy: 3, cheer: 0, nudge: -6, love: 5, sleep: 7 } as const;
	const beakOpen = $derived(mood === 'cheer' || mood === 'love');

	const body =
		'M200 56C272 56 316 104 322 172C328 232 326 276 304 312C284 342 246 356 200 356C154 356 116 342 96 312C74 276 72 232 78 172C84 104 128 56 200 56Z';
	const face =
		'M200 108C182 78 142 72 116 92C86 116 88 164 104 196C122 230 168 262 200 284C232 262 278 230 296 196C312 164 314 116 284 92C258 72 218 78 200 108Z';
	const wing =
		'M98 206C60 212 28 250 22 296C20 314 34 322 47 312C50 326 66 330 77 317C85 325 98 321 103 308C116 272 118 232 98 206Z';
	const tuft =
		'M194 72C168 58 154 38 156 14C173 16 186 26 193 40C193 21 203 4 220 -6C229 10 229 27 222 41C233 32 247 29 261 34C257 55 238 72 214 76Z';
</script>

<defs>
	<linearGradient id="{uid}-skin" gradientUnits="userSpaceOnUse" x1="200" y1="56" x2="200" y2="356">
		<stop offset="0" stop-color="#FF9466" />
		<stop offset="1" stop-color="#FB4650" />
	</linearGradient>
	<linearGradient id="{uid}-face" gradientUnits="userSpaceOnUse" x1="200" y1="80" x2="200" y2="284">
		<stop offset="0" stop-color="#FFE9C9" />
		<stop offset="1" stop-color="#FFC792" />
	</linearGradient>
	<linearGradient id="{uid}-teal" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#4BE0DD" />
		<stop offset="1" stop-color="#0F9DBA" />
	</linearGradient>
	<linearGradient id="{uid}-beak" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0" stop-color="#FFD94A" />
		<stop offset="1" stop-color="#FF9A14" />
	</linearGradient>
</defs>

{#each [164, 236] as cx (cx)}
	<path
		d="M{cx} 348V366M{cx - 20} 371Q{cx - 9} 364 {cx} 366Q{cx + 9} 364 {cx + 20} 371M{cx} 366V373"
		fill="none"
		stroke="#FF9A14"
		stroke-width="14"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
{/each}

<Joint at={[200, 340]} rotate={tilt[mood]}>
	<g class="bob">
		<Joint at={[266, 322]} motion="sway">
			<Volume
				d={limb(
					[
						[262, 312],
						[306, 334],
						[338, 340],
						[374, 324]
					],
					44,
					28
				)}
				fill="url(#{uid}-teal)"
				shade="#0B7F98"
				shift={[-4, -8]}
				rim={0.6}
			/>
			<Volume
				d={limb(
					[
						[252, 318],
						[288, 350],
						[318, 362],
						[350, 358]
					],
					44,
					26
				)}
				fill="url(#{uid}-teal)"
				shade="#0B7F98"
				shift={[-4, -8]}
				rim={0.6}
			/>
		</Joint>

		<Joint at={[204, 76]} motion="flicker">
			<Volume d={tuft} fill="url(#{uid}-teal)" shade="#0B7F98" shift={[-5, -4]} rim={0.85} rimWidth={6} />
		</Joint>

		<Volume d={body} fill="url(#{uid}-skin)" shade="#D92B43" shift={[-9, -12]} rim={0.95} rimWidth={9}>
			<g fill="none" stroke="#FFA98A" stroke-width="8" stroke-linecap="round">
				<path d="M160 304Q172 318 184 304" />
				<path d="M216 304Q228 318 240 304" />
				<path d="M188 330Q200 344 212 330" />
			</g>
			<path d={face} fill="url(#{uid}-face)" />
		</Volume>

		<Joint at={[96, 218]} rotate={arms[mood][0]} motion="flap-soft">
			<Volume d={wing} fill="url(#{uid}-teal)" shade="#0B7F98" shift={[-7, -8]} rim={0.85} rimWidth={7} />
		</Joint>
		<g transform="matrix(-1 0 0 1 400 0)">
			<Joint at={[96, 218]} rotate={-arms[mood][1]} motion={mood === 'nudge' ? 'wave' : 'flap-soft'}>
				<Volume d={wing} fill="url(#{uid}-teal)" shade="#0B7F98" shift={[7, -8]} rim={0.85} rimWidth={7} />
			</Joint>
		</g>

		<Face
			{mood}
			{gaze}
			y={156}
			gap={96}
			eye={[74, 90]}
			pupil={[50, 66]}
			ink="#3A1020"
			cheek="#FF8B73"
			cheekAt={[80, 58]}
			stroke={12}
		/>
		{#if beakOpen}
			<path d="M178 200Q200 262 222 200Z" fill="#8E1B34" stroke="#FF9A14" stroke-width="8" stroke-linejoin="round" />
			<ellipse cx="200" cy="222" rx="10" ry="9" fill="#FF6B81" />
		{/if}
		<Volume
			d={
				beakOpen
					? 'M200 176C222 176 236 188 233 200C230 210 214 210 200 210C186 210 170 210 167 200C164 188 178 176 200 176Z'
					: 'M200 178C220 178 233 189 230 202C227 218 212 230 200 236C188 230 173 218 170 202C167 189 180 178 200 178Z'
			}
			fill="url(#{uid}-beak)"
			shade="#EE7A05"
			shift={[-4, -7]}
			rim={1}
			rimWidth={5}
		/>
	</g>
</Joint>
