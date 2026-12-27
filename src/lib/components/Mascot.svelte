<script module lang="ts">
	export type MascotMood = 'happy' | 'celebrate' | 'nudge' | 'cozy';
</script>

<script lang="ts">
	let {
		mood = 'happy',
		size = 96,
		animated = true,
		class: className = ''
	}: { mood?: MascotMood; size?: number; animated?: boolean; class?: string } = $props();

	const uid = $props.id();
	const labels: Record<MascotMood, string> = {
		happy: 'Pépin, la mascotte HomeQuest, sourit',
		celebrate: 'Pépin fait la fête',
		nudge: 'Pépin vous encourage',
		cozy: 'Pépin est tout content'
	};
</script>

<svg
	class={['mascot', animated && `mood-${mood}`, className]}
	width={size}
	height={size}
	viewBox="0 0 200 200"
	role="img"
	aria-label={labels[mood]}
>
	<defs>
		<radialGradient id="{uid}-body" cx="38%" cy="30%" r="80%">
			<stop offset="0%" stop-color="#FFE29A" />
			<stop offset="55%" stop-color="#F7C04F" />
			<stop offset="100%" stop-color="#E49B22" />
		</radialGradient>
		<linearGradient id="{uid}-roof" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#C7C1FA" />
			<stop offset="100%" stop-color="#8E85E6" />
		</linearGradient>
		<linearGradient id="{uid}-leaf" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#8FD0A8" />
			<stop offset="100%" stop-color="#438562" />
		</linearGradient>
		<radialGradient id="{uid}-cheek">
			<stop offset="0%" stop-color="#F28C6B" stop-opacity="0.75" />
			<stop offset="100%" stop-color="#F28C6B" stop-opacity="0" />
		</radialGradient>
	</defs>

	<ellipse class="shadow" cx="100" cy="190" rx="54" ry="7" fill="#2D312E" opacity="0.12" />

	<g class="figure">
		{#if mood === 'celebrate'}
			<g class="arm arm-left raised">
				<ellipse cx="20" cy="112" rx="11" ry="17" fill="#F1B33F" transform="rotate(-35 20 112)" />
			</g>
			<g class="arm arm-right raised">
				<ellipse cx="180" cy="112" rx="11" ry="17" fill="#F1B33F" transform="rotate(35 180 112)" />
			</g>
		{:else}
			<g class="arm arm-left">
				<ellipse cx="30" cy="142" rx="10" ry="14" fill="#EDAA35" transform="rotate(20 30 142)" />
			</g>
			<g class={['arm arm-right', mood === 'nudge' && 'waving']}>
				{#if mood === 'nudge'}
					<ellipse cx="181" cy="116" rx="10" ry="16" fill="#F1B33F" transform="rotate(30 181 116)" />
				{:else}
					<ellipse cx="170" cy="142" rx="10" ry="14" fill="#EDAA35" transform="rotate(-20 170 142)" />
				{/if}
			</g>
		{/if}

		<path
			d="M100 62 C150 62 176 98 176 134 C176 167 146 182 100 182 C54 182 24 167 24 134 C24 98 50 62 100 62 Z"
			fill="url(#{uid}-body)"
		/>
		<path
			d="M38 150 C46 170 72 178 100 178 C128 178 154 170 162 150 C150 166 128 172 100 172 C72 172 50 166 38 150 Z"
			fill="#D98E1E"
			opacity="0.35"
		/>
		<ellipse cx="50" cy="118" rx="9" ry="15" fill="#FFFFFF" opacity="0.5" transform="rotate(20 50 118)" />
		<circle cx="56" cy="140" r="3" fill="#FFFFFF" opacity="0.55" />

		<g class="roof">
			<path
				d="M34 94 Q24 94 32 86 L88 42 Q100 32 112 42 L168 86 Q176 94 166 94 Q100 108 34 94 Z"
				fill="url(#{uid}-roof)"
			/>
			<path d="M52 86 L92 54 Q98 49 100 55 L64 86 Q58 91 52 86 Z" fill="#FFFFFF" opacity="0.45" />
			<g class="sprout">
				<path d="M100 38 C95 25 84 21 78 23 C80 32 89 38 100 38 Z" fill="url(#{uid}-leaf)" />
				<path d="M100 38 C105 23 117 19 123 22 C120 32 111 38 100 38 Z" fill="url(#{uid}-leaf)" />
				<path d="M100 38 L100 42" stroke="#438562" stroke-width="3" stroke-linecap="round" />
			</g>
		</g>

		<ellipse cx="52" cy="152" rx="14" ry="9" fill="url(#{uid}-cheek)" />
		<ellipse cx="148" cy="152" rx="14" ry="9" fill="url(#{uid}-cheek)" />

		{#if mood === 'celebrate'}
			<path d="M64 130 Q78 112 92 130" fill="none" stroke="#2D312E" stroke-width="6" stroke-linecap="round" />
			<path d="M108 130 Q122 112 136 130" fill="none" stroke="#2D312E" stroke-width="6" stroke-linecap="round" />
			<path d="M86 146 Q100 150 114 146 Q112 168 100 168 Q88 168 86 146 Z" fill="#2D312E" />
			<path d="M92 160 Q100 154 108 160 Q105 167 100 167 Q95 167 92 160 Z" fill="#F28C6B" />
		{:else if mood === 'cozy'}
			<path d="M66 128 Q78 138 90 128" fill="none" stroke="#2D312E" stroke-width="5.5" stroke-linecap="round" />
			<path d="M110 128 Q122 138 134 128" fill="none" stroke="#2D312E" stroke-width="5.5" stroke-linecap="round" />
			<path d="M91 150 Q100 157 109 150" fill="none" stroke="#2D312E" stroke-width="4.5" stroke-linecap="round" />
		{:else}
			<g class="eyes">
				<ellipse cx="78" cy="127" rx="17" ry="21" fill="#FFFFFF" />
				<ellipse cx="122" cy="127" rx="17" ry="21" fill="#FFFFFF" />
				{#if mood === 'nudge'}
					<circle cx="85" cy="121" r="11" fill="#2D312E" />
					<circle cx="129" cy="121" r="11" fill="#2D312E" />
					<circle cx="88" cy="116" r="4" fill="#FFFFFF" />
					<circle cx="132" cy="116" r="4" fill="#FFFFFF" />
				{:else}
					<circle cx="81" cy="130" r="11.5" fill="#2D312E" />
					<circle cx="119" cy="130" r="11.5" fill="#2D312E" />
					<circle cx="76" cy="124" r="4.5" fill="#FFFFFF" />
					<circle cx="114" cy="124" r="4.5" fill="#FFFFFF" />
					<circle cx="85" cy="135" r="2" fill="#FFFFFF" />
					<circle cx="123" cy="135" r="2" fill="#FFFFFF" />
				{/if}
			</g>
			{#if mood === 'nudge'}
				<ellipse cx="103" cy="161" rx="6" ry="7" fill="#2D312E" />
			{:else}
				<path d="M89 158 Q100 168 111 158" fill="none" stroke="#2D312E" stroke-width="5" stroke-linecap="round" />
			{/if}
		{/if}
	</g>

	{#if mood === 'celebrate'}
		<g class="sparkles">
			<path class="sparkle s1" d="M26 50 L30 60 L40 64 L30 68 L26 78 L22 68 L12 64 L22 60 Z" fill="#F4B942" />
			<path class="sparkle s2" d="M172 36 L175 44 L183 47 L175 50 L172 58 L169 50 L161 47 L169 44 Z" fill="#A79FF0" />
			<circle class="sparkle s3" cx="160" cy="76" r="5" fill="#58A57B" />
			<circle class="sparkle s1" cx="44" cy="30" r="4" fill="#F28C6B" />
		</g>
	{:else if mood === 'cozy'}
		<path class="heart" d="M160 58 C160 52 168 50 170 56 C172 50 180 52 180 58 C180 65 170 70 170 70 C170 70 160 65 160 58 Z" fill="#F28C6B" />
	{/if}
</svg>

<style>
	.mascot {
		display: block;
		overflow: visible;
		flex-shrink: 0;
	}

	.figure,
	.eyes,
	.arm,
	.sparkle,
	.heart,
	.sprout,
	.shadow {
		transform-box: fill-box;
		transform-origin: center;
	}

	.arm-left.raised,
	.arm-right.raised,
	.waving {
		transform-origin: bottom center;
	}

	.mood-happy .figure,
	.mood-nudge .figure {
		animation: float 3.2s ease-in-out infinite;
	}

	.mood-happy .shadow,
	.mood-nudge .shadow {
		animation: shadow 3.2s ease-in-out infinite;
	}

	.mood-happy .eyes,
	.mood-nudge .eyes {
		animation: blink 4.5s infinite;
	}

	.mood-happy .sprout,
	.mood-cozy .sprout {
		animation: sway 3.6s ease-in-out infinite;
	}

	.mood-nudge .figure {
		rotate: -4deg;
	}

	.mood-nudge .waving {
		animation: wave 1.1s ease-in-out infinite;
	}

	.mood-celebrate .figure {
		animation: bounce 0.9s cubic-bezier(0.3, 1.6, 0.6, 1) infinite;
	}

	.mood-celebrate .sprout {
		animation: sway 0.45s ease-in-out infinite;
	}

	.mood-celebrate .raised {
		animation: cheer 0.9s ease-in-out infinite;
	}

	.mood-celebrate .sparkle {
		animation: twinkle 1.2s ease-in-out infinite;
	}

	.mood-celebrate .s2 {
		animation-delay: 0.3s;
	}

	.mood-celebrate .s3 {
		animation-delay: 0.6s;
	}

	.mood-cozy .figure {
		animation: breathe 4.5s ease-in-out infinite;
	}

	.mood-cozy .heart {
		animation: heart 3s ease-in-out infinite;
	}

	@keyframes float {
		50% {
			translate: 0 -5px;
		}
	}

	@keyframes shadow {
		50% {
			scale: 0.85;
			opacity: 0.08;
		}
	}

	@keyframes blink {
		0%,
		92%,
		100% {
			scale: 1 1;
		}
		95% {
			scale: 1 0.1;
		}
	}

	@keyframes sway {
		50% {
			rotate: 8deg;
		}
	}

	@keyframes wave {
		50% {
			rotate: -22deg;
		}
	}

	@keyframes bounce {
		0%,
		100% {
			translate: 0 0;
			scale: 1 1;
		}
		30% {
			translate: 0 -12px;
			scale: 0.96 1.05;
		}
		60% {
			translate: 0 0;
			scale: 1.05 0.95;
		}
	}

	@keyframes cheer {
		50% {
			rotate: 12deg;
		}
	}

	@keyframes twinkle {
		0%,
		100% {
			opacity: 0.3;
			scale: 0.6;
		}
		50% {
			opacity: 1;
			scale: 1.15;
		}
	}

	@keyframes breathe {
		50% {
			scale: 1.03 0.97;
		}
	}

	@keyframes heart {
		0%,
		100% {
			opacity: 0;
			translate: 0 6px;
		}
		40%,
		70% {
			opacity: 1;
			translate: 0 -4px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.mascot :global(*) {
			animation: none !important;
		}
	}
</style>
