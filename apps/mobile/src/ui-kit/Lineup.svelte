<script lang="ts">
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import type { Gaze, MascotName } from '#lib/brand/mascots/types.ts';
	import { roster } from '#lib/brand/roster.ts';

	let { selected, onselect }: { selected: MascotName; onselect: (name: MascotName) => void } = $props();

	let gazes = $state<Partial<Record<MascotName, Gaze>>>({});
	let hovered = $state<MascotName | null>(null);
	let reel = $state<HTMLElement>();
	const panels = $state<Partial<Record<MascotName, HTMLElement>>>({});

	$effect(() => {
		const panel = panels[selected];
		if (!reel || !panel || reel.scrollWidth <= reel.clientWidth) return;
		const left = panel.offsetLeft - reel.offsetLeft - (reel.clientWidth - panel.offsetWidth) / 2;
		reel.scrollTo({ left, behavior: 'smooth' });
	});

	function follow(event: PointerEvent) {
		for (const { name } of roster) {
			const box = panels[name]?.getBoundingClientRect();
			if (!box) continue;
			const x = (event.clientX - (box.left + box.width / 2)) / 260;
			const y = (event.clientY - (box.top + box.height * 0.6)) / 260;
			gazes[name] = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
		}
	}
</script>

<svelte:window onpointermove={follow} />

<div class="lineup" bind:this={reel} role="group" aria-label="Choix de la mascotte">
	{#each roster as entry (entry.name)}
		<button
			type="button"
			class={[entry.name === selected && 'selected']}
			data-mascot={entry.name}
			aria-pressed={entry.name === selected}
			bind:this={panels[entry.name]}
			onclick={() => onselect(entry.name)}
			onpointerenter={() => (hovered = entry.name)}
			onpointerleave={() => (hovered = null)}
		>
			<span class="name">{entry.label}</span>
			<span class="species">{entry.species}</span>
			<span class="figure">
				<Mascot
					name={entry.name}
					size="100%"
					mood={entry.name === selected ? 'cheer' : hovered === entry.name ? 'love' : 'happy'}
					gaze={gazes[entry.name]}
				/>
			</span>
		</button>
	{/each}
</div>

<style>
	.lineup {
		display: flex;
		gap: 12px;
		height: 500px;
	}

	button {
		position: relative;
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		align-items: flex-start;
		min-width: 0;
		padding: 24px 22px;
		border: 0;
		border-radius: 34px;
		background: linear-gradient(var(--scene-from), var(--scene-to));
		color: var(--on-scene);
		text-align: left;
		cursor: pointer;
		overflow: hidden;
		-webkit-tap-highlight-color: transparent;
		transition: flex-grow 520ms var(--settle);
	}

	.selected {
		flex-grow: 1.9;
	}

	button::before {
		content: '';
		position: absolute;
		bottom: -190px;
		left: 50%;
		width: 640px;
		height: 270px;
		border-radius: 50%;
		background: rgb(255 255 255 / 0.34);
		transform: translateX(-50%);
	}

	.name {
		font: 900 2.5rem/1 var(--type-display);
		letter-spacing: -0.01em;
	}

	.species {
		margin-top: 6px;
		font: 600 1rem/1.25 var(--type-body);
	}

	.figure {
		position: absolute;
		bottom: 22px;
		left: 50%;
		width: 204px;
		height: 204px;
		transform: translateX(-50%);
		transition:
			width 520ms var(--settle),
			height 520ms var(--settle);
	}

	.selected .figure {
		width: 330px;
		height: 330px;
	}

	button:focus-visible {
		outline: 4px solid var(--ink);
		outline-offset: 3px;
	}

	@media (max-width: 1100px) {
		.lineup {
			height: 430px;
			margin: 0 calc(-1 * var(--gutter));
			padding: 0 var(--gutter);
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			scroll-padding: 0 var(--gutter);
			scrollbar-width: none;
		}

		button,
		.selected {
			flex: 0 0 min(74vw, 300px);
			scroll-snap-align: center;
		}

		.figure,
		.selected .figure {
			width: 264px;
			height: 264px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		button,
		.figure {
			transition: none;
		}
	}
</style>
