<script lang="ts">
	import Glyph from '../brand/icons/Glyph.svelte';

	let {
		checked,
		label,
		type = 'button',
		disabled = false,
		onchange
	}: {
		checked: boolean;
		label: string;
		type?: 'button' | 'submit';
		disabled?: boolean;
		onchange?: ((checked: boolean) => void) | undefined;
	} = $props();
</script>

<button
	{type}
	class={['check', checked && 'checked']}
	role="checkbox"
	aria-checked={checked}
	aria-label={label}
	{disabled}
	onclick={() => onchange?.(!checked)}
>
	<span class="mark"><Glyph name="check" size={26} weight={3.6} /></span>
	{#if checked}
		<svg class="burst" viewBox="0 0 100 100" aria-hidden="true">
			{#each [0, 45, 90, 135, 180, 225, 270, 315] as angle (angle)}
				<path d="M50 14V4" transform="rotate({angle} 50 50)" />
			{/each}
		</svg>
	{/if}
</button>

<style>
	.check {
		position: relative;
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: 48px;
		height: 46px;
		margin: 0 0 var(--edge);
		padding: 0;
		border: 0;
		border-radius: 17px;
		background: var(--surface);
		box-shadow:
			inset 0 0 0 3px var(--line-strong),
			0 var(--edge) 0 var(--line-strong);
		color: var(--line-strong);
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 90ms ease-out,
			box-shadow 90ms ease-out,
			background 160ms ease-out;
	}

	.mark {
		display: grid;
		transform: scale(0.82);
		transition: transform 380ms var(--spring);
	}

	.checked {
		background: var(--hero-500);
		box-shadow:
			inset 0 2px 0 rgb(255 255 255 / 0.36),
			0 var(--edge) 0 var(--hero-600);
		color: var(--on-hero);
	}

	.checked .mark {
		transform: scale(1);
	}

	.check:active {
		transform: translateY(var(--edge));
		box-shadow: inset 0 0 0 3px var(--hero-line);
	}

	.check:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 4px;
	}

	.burst {
		position: absolute;
		inset: -26px;
		width: calc(100% + 52px);
		height: calc(100% + 52px);
		fill: none;
		stroke: var(--spark);
		stroke-width: 6;
		stroke-linecap: round;
		pointer-events: none;
		animation: burst 560ms var(--settle) forwards;
	}

	@keyframes burst {
		0% {
			transform: scale(0.45);
			opacity: 1;
		}
		100% {
			transform: scale(1.08);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.burst {
			display: none;
		}

		.mark {
			transition: none;
		}
	}
</style>
