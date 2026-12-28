<script lang="ts">
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import type { Gaze, MascotMood } from '#lib/brand/mascots/types.ts';
	import type { RosterEntry } from '#lib/brand/roster.ts';
	import type { ObjectName } from '#lib/brand/icons/objects.ts';
	import Bubble from '#lib/ui/Bubble.svelte';
	import Chip from '#lib/ui/Chip.svelte';
	import Tile from '#lib/ui/Tile.svelte';

	let { mascot }: { mascot: RosterEntry } = $props();

	const moods: { id: MascotMood; label: string }[] = [
		{ id: 'happy', label: 'Accueil' },
		{ id: 'cheer', label: 'Tâche faite' },
		{ id: 'nudge', label: 'Retard' },
		{ id: 'love', label: 'Récompense' },
		{ id: 'sleep', label: 'Journée finie' }
	];
	const ties: {
		key: keyof RosterEntry['ties'];
		label: string;
		object: ObjectName;
		tone: 'flame' | 'spark' | 'hero';
	}[] = [
		{ key: 'streak', label: 'La série', object: 'flame', tone: 'flame' },
		{ key: 'pot', label: 'La cagnotte', object: 'spark', tone: 'spark' },
		{ key: 'quests', label: 'Les quêtes', object: 'trophy', tone: 'hero' }
	];

	let mood = $state<MascotMood>('happy');
	let gaze = $state<Gaze | undefined>();
	let stage = $state<HTMLElement>();

	function follow(event: PointerEvent) {
		const box = stage?.getBoundingClientRect();
		if (!box) return;
		const x = (event.clientX - (box.left + box.width / 2)) / 320;
		const y = (event.clientY - (box.top + box.height / 2)) / 320;
		gaze = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
	}
</script>

<svelte:window onpointermove={follow} />

<div class="spotlight">
	<div class="stage" bind:this={stage}>
		<Bubble tail="bottom">{mascot.lines[mood]}</Bubble>
		<div class="figure">
			<Mascot name={mascot.name} {mood} {gaze} size="100%" label="{mascot.label}, {mascot.species}" />
		</div>
	</div>

	<div class="text">
		<h2>{mascot.label}.<br />{mascot.tagline}</h2>
		<p>{mascot.story}</p>
		<dl>
			{#each ties as tie (tie.key)}
				<div>
					<Tile object={tie.object} size={50} tone={tie.tone} />
					<span>
						<dt>{tie.label}</dt>
						<dd>{mascot.ties[tie.key]}</dd>
					</span>
				</div>
			{/each}
		</dl>
		<div class="moods" role="group" aria-label="Humeurs de {mascot.label}">
			{#each moods as item (item.id)}
				<Chip active={mood === item.id} onclick={() => (mood = item.id)}>{item.label}</Chip>
			{/each}
		</div>
	</div>
</div>

<style>
	.spotlight {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: 56px;
	}

	.stage {
		display: grid;
		justify-items: center;
		gap: 30px;
		padding: 34px 24px 30px;
		border-radius: 40px;
		background: linear-gradient(var(--scene-from), var(--scene-to));
	}

	.figure {
		width: min(100%, 400px);
		aspect-ratio: 1;
	}

	h2 {
		margin: 0;
		font: 900 clamp(2.125rem, 4vw, 3.25rem) / 1 var(--type-display);
		letter-spacing: -0.012em;
		text-wrap: balance;
	}

	p {
		max-width: 36em;
		margin: 18px 0 0;
		color: var(--ink-soft);
		font: 500 1.1875rem/1.55 var(--type-body);
	}

	dl {
		display: grid;
		gap: 14px;
		margin: 28px 0 30px;
	}

	dl div {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	dt {
		color: var(--ink-soft);
		font: 600 0.9375rem/1.2 var(--type-body);
	}

	dd {
		margin: 3px 0 0;
		font: 700 1.1875rem/1.2 var(--type-display);
	}

	.moods {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	@media (max-width: 900px) {
		.spotlight {
			grid-template-columns: minmax(0, 1fr);
			gap: 30px;
		}
	}
</style>
