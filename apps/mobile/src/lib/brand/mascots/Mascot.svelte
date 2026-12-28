<script lang="ts">
	import { characters } from './characters.ts';
	import { heart, sparkle } from './geometry.ts';
	import type { Gaze, MascotMood, MascotName } from './types.ts';

	let {
		name,
		mood = 'happy',
		size = 200,
		gaze = { x: 0.35, y: 0.1 },
		animated = true,
		shadow = true,
		effects = true,
		label,
		class: className
	}: {
		name: MascotName;
		mood?: MascotMood;
		size?: number | string;
		gaze?: Gaze | undefined;
		animated?: boolean;
		shadow?: boolean;
		effects?: boolean;
		label?: string;
		class?: string;
	} = $props();

	const Character = $derived(characters[name]);
</script>

<svg
	viewBox="0 0 400 400"
	width={size}
	height={size}
	class={['mascot', animated && 'animated', mood, className]}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
>
	{#if shadow}<ellipse class="shadow" cx="200" cy="378" rx="122" ry="12" fill="#1D1533" opacity="0.14" />{/if}

	<g class="figure"><Character {mood} {gaze} /></g>

	{#if effects && mood === 'cheer'}
		<g class="effects">
			<path class="pop" d={sparkle(30, 92, 20)} fill="#FFC22E" />
			<path class="pop late" d={sparkle(374, 78, 16)} fill="#FF7A9C" />
			<path class="pop later" d={sparkle(352, 24, 11)} fill="#5CC8FF" />
			<circle class="pop later" cx="58" cy="40" r="7" fill="#5CC8FF" />
			<circle class="pop" cx="384" cy="136" r="6" fill="#FFC22E" />
		</g>
	{:else if effects && mood === 'love'}
		<g class="effects">
			<path class="rise" d={heart(368, 72, 17)} fill="#FF3D6E" style:rotate="14deg" />
			<path class="rise late" d={heart(28, 96, 13)} fill="#FF7A9C" style:rotate="-16deg" />
			<path class="rise later" d={heart(338, 24, 9)} fill="#FF7A9C" style:rotate="8deg" />
		</g>
	{:else if effects && mood === 'sleep'}
		<g class="effects" fill="none" stroke="#8D86A8" stroke-linecap="round" stroke-linejoin="round">
			<path class="rise" d="M340 84H364L340 112H364" stroke-width="9" />
			<path class="rise late" d="M370 40H388L370 61H388" stroke-width="7" />
		</g>
	{/if}
</svg>

<style>
	.mascot {
		display: block;
		flex-shrink: 0;
		overflow: visible;
	}

	.shadow,
	.effects > * {
		transform-box: fill-box;
		transform-origin: center;
	}

	.animated :global(.bob) {
		transform-origin: 200px 340px;
		animation: breathe 3.4s ease-in-out infinite;
	}

	.animated :global(.eye) {
		animation: blink 4.8s infinite;
	}

	.animated :global(.pupil) {
		transition: transform 160ms ease-out;
	}

	.animated :global(.sway) {
		animation: sway 3.6s ease-in-out infinite;
	}

	.animated :global(.sway-soft),
	.animated :global(.flap-soft) {
		animation: sway-soft 3s ease-in-out infinite;
	}

	.animated :global(.wave) {
		animation: wave 1.1s ease-in-out infinite;
	}

	.animated :global(.wave-soft) {
		animation: wave-soft 1.1s ease-in-out infinite;
	}

	.animated :global(.flap) {
		animation: flap 2.6s ease-in-out infinite;
	}

	.animated :global(.twitch) {
		animation: sway-soft 2.4s ease-in-out infinite;
	}

	.animated :global(.flicker) {
		animation: flicker 1.4s ease-in-out infinite;
	}

	.animated :global(.flicker-slow) {
		animation: flicker 3.2s ease-in-out infinite;
	}

	.animated.cheer .figure {
		transform-origin: 200px 376px;
		animation: jump 0.86s cubic-bezier(0.36, 0, 0.4, 1) infinite;
	}

	.animated.cheer .shadow {
		animation: jump-shadow 0.86s cubic-bezier(0.36, 0, 0.4, 1) infinite;
	}

	.animated.cheer :global(.flap) {
		animation-duration: 0.4s;
	}

	.animated.sleep :global(.bob) {
		animation-duration: 5s;
	}

	.animated .pop {
		animation: pop 1.3s ease-in-out infinite;
	}

	.animated .rise {
		animation: rise 2.8s ease-in-out infinite;
	}

	.animated .late {
		animation-delay: -0.5s;
	}

	.animated .later {
		animation-delay: -0.9s;
	}

	.animated .rise.late {
		animation-delay: -1s;
	}

	.animated .rise.later {
		animation-delay: -1.9s;
	}

	@keyframes breathe {
		50% {
			transform: scale(1.012, 0.985);
		}
	}

	@keyframes blink {
		0%,
		94%,
		100% {
			transform: scaleY(1);
		}
		97% {
			transform: scaleY(0.06);
		}
	}

	@keyframes sway {
		50% {
			transform: rotate(-7deg);
		}
	}

	@keyframes sway-soft {
		50% {
			transform: rotate(-4deg);
		}
	}

	@keyframes wave {
		50% {
			transform: rotate(-20deg);
		}
	}

	@keyframes wave-soft {
		50% {
			transform: rotate(-11deg);
		}
	}

	@keyframes flap {
		50% {
			transform: rotate(9deg);
		}
	}

	@keyframes flicker {
		50% {
			transform: scale(0.97, 1.07) skewX(-3deg);
		}
	}

	@keyframes jump {
		0%,
		100% {
			transform: scale(1.05, 0.94);
		}
		45% {
			transform: translateY(-22px) scale(0.98, 1.03);
		}
	}

	@keyframes jump-shadow {
		45% {
			transform: scale(0.78);
			opacity: 0.09;
		}
	}

	@keyframes pop {
		0%,
		100% {
			transform: scale(0.55);
		}
		50% {
			transform: scale(1.15);
		}
	}

	@keyframes rise {
		0% {
			opacity: 0;
			translate: 0 12px;
		}
		35%,
		65% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			translate: 0 -14px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mascot :global(*) {
			animation: none !important;
		}
	}
</style>
