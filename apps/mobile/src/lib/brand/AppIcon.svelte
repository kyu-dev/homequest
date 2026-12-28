<script lang="ts">
	import { characters } from './mascots/characters.ts';
	import type { MascotMood, MascotName } from './mascots/types.ts';
	import { portraits } from './portraits.ts';

	let {
		name,
		size = 120,
		mood = 'happy',
		bleed = false,
		zoom = 1,
		class: className
	}: { name: MascotName; size?: number; mood?: MascotMood; bleed?: boolean; zoom?: number; class?: string } = $props();

	const uid = $props.id();
	const squircle =
		'M512 256C512.0 295.0 511.7 347.6 511.2 373.0C510.6 398.4 509.7 398.2 508.6 408.2C507.5 418.2 506.1 425.6 504.3 432.9C502.6 440.2 500.6 446.3 498.2 452.1C495.9 457.9 493.2 462.9 490.2 467.5C487.2 472.2 483.8 476.3 480.1 480.1C476.3 483.8 472.2 487.2 467.5 490.2C462.9 493.2 457.9 495.9 452.1 498.2C446.3 500.6 440.2 502.6 432.9 504.3C425.6 506.1 418.2 507.5 408.2 508.6C398.2 509.7 398.4 510.6 373.0 511.2C347.6 511.7 295.0 512.0 256.0 512.0C217.0 512.0 164.4 511.7 139.0 511.2C113.6 510.6 113.8 509.7 103.8 508.6C93.8 507.5 86.4 506.1 79.1 504.3C71.8 502.6 65.7 500.6 59.9 498.2C54.1 495.9 49.1 493.2 44.5 490.2C39.8 487.2 35.7 483.8 31.9 480.1C28.2 476.3 24.8 472.2 21.8 467.5C18.8 462.9 16.1 457.9 13.8 452.1C11.4 446.3 9.4 440.2 7.7 432.9C5.9 425.6 4.5 418.2 3.4 408.2C2.3 398.2 1.4 398.4 0.8 373.0C0.3 347.6 0.0 295.0 0.0 256.0C0.0 217.0 0.3 164.4 0.8 139.0C1.4 113.6 2.3 113.8 3.4 103.8C4.5 93.8 5.9 86.4 7.7 79.1C9.4 71.8 11.4 65.7 13.8 59.9C16.1 54.1 18.8 49.1 21.8 44.5C24.8 39.8 28.2 35.7 31.9 31.9C35.7 28.2 39.8 24.8 44.5 21.8C49.1 18.8 54.1 16.1 59.9 13.8C65.7 11.4 71.8 9.4 79.1 7.7C86.4 5.9 93.8 4.5 103.8 3.4C113.8 2.3 113.6 1.4 139.0 0.8C164.4 0.3 217.0 0.0 256.0 0.0C295.0 -0.0 347.6 0.3 373.0 0.8C398.4 1.4 398.2 2.3 408.2 3.4C418.2 4.5 425.6 5.9 432.9 7.7C440.2 9.4 446.3 11.4 452.1 13.8C457.9 16.1 462.9 18.8 467.5 21.8C472.2 24.8 476.3 28.2 480.1 31.9C483.8 35.7 487.2 39.8 490.2 44.5C493.2 49.1 495.9 54.1 498.2 59.9C500.6 65.7 502.6 71.8 504.3 79.1C506.1 86.4 507.5 93.8 508.6 103.8C509.7 113.8 510.6 113.6 511.2 139.0C511.7 164.4 512.0 217.0 512.0 256.0Z';
	const portrait = $derived(portraits[name]);
	const Character = $derived(characters[name]);
</script>

<svg viewBox="0 0 512 512" width={size} height={size} class={className} role="img" aria-label="Icône HomeQuest">
	<defs>
		<linearGradient id="{uid}-bg" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color={portrait.from} />
			<stop offset="1" stop-color={portrait.to} />
		</linearGradient>
		<linearGradient id="{uid}-edge" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#fff" stop-opacity="0.9" />
			<stop offset="0.45" stop-color="#fff" stop-opacity="0.1" />
			<stop offset="1" stop-color="#fff" stop-opacity="0.25" />
		</linearGradient>
		<clipPath id="{uid}-clip">
			{#if bleed}<rect width="512" height="512" />{:else}<path d={squircle} />{/if}
		</clipPath>
	</defs>
	<g clip-path="url(#{uid}-clip)">
		<rect width="512" height="512" fill="url(#{uid}-bg)" />
		<svg
			viewBox={portrait.frame}
			x={256 - 256 * zoom}
			y={512 - 512 * zoom}
			width={512 * zoom}
			height={512 * zoom}
			overflow="visible"
		>
			<Character {mood} gaze={{ x: 0.35, y: 0.1 }} />
		</svg>
	</g>
	{#if !bleed}
		<path
			d={squircle}
			fill="none"
			stroke="url(#{uid}-edge)"
			stroke-width="5"
			transform="translate(2.5 2.5) scale(0.99)"
		/>
	{/if}
</svg>
