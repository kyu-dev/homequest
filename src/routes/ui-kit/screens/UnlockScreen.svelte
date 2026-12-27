<script lang="ts">
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import ObjectIcon from '#lib/brand/icons/ObjectIcon.svelte';
	import type { RosterEntry } from '#lib/brand/roster.ts';
	import Button from '#lib/ui/Button.svelte';
	import Pill from '#lib/ui/Pill.svelte';

	let { mascot }: { mascot: RosterEntry } = $props();

	const confetti = Array.from({ length: 26 }, (_, index) => ({
		x: (index * 61 + 17) % 100,
		y: (index * 37 + 9) % 56,
		turn: (index * 47) % 180,
		color: ['var(--spark)', 'var(--hero-500)', '#fff', 'var(--pop)'][index % 4]
	}));
</script>

<div class="page">
	<svg class="rays" viewBox="-200 -200 400 400" aria-hidden="true">
		{#each Array.from({ length: 12 }, (_, index) => index * 30) as angle (angle)}
			<path d="M0 0L-34 -420H34Z" transform="rotate({angle})" fill="#fff" opacity="0.3" />
		{/each}
	</svg>
	{#each confetti as piece, index (index)}
		<i style:left="{piece.x}%" style:top="{piece.y}%" style:rotate="{piece.turn}deg" style:background={piece.color}></i>
	{/each}

	<div class="stage">
		<Mascot name={mascot.name} mood="love" size={280} label="{mascot.label} fait la fête" />
		<span class="prize"><ObjectIcon name="pizza" size={76} /></span>
	</div>

	<div class="sheet">
		<h2>Soirée pizza débloquée</h2>
		<p>{mascot.lines.love}</p>
		<Pill tone="spark" object="spark">200 dépensés, reste 35</Pill>
		<Button block size="l" variant="spark">On en profite</Button>
	</div>
</div>

<style>
	.page {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: flex-end;
		overflow: hidden;
		background: linear-gradient(var(--scene-from), var(--scene-to));
	}

	.rays {
		position: absolute;
		top: 250px;
		left: 50%;
		width: 1100px;
		height: 1100px;
		transform: translate(-50%, -50%);
	}

	i {
		position: absolute;
		width: 9px;
		height: 16px;
		border-radius: 3px;
	}

	.stage {
		position: relative;
		display: grid;
		justify-items: center;
		margin-bottom: 26px;
	}

	.prize {
		position: absolute;
		right: 34px;
		bottom: -16px;
		display: grid;
		place-items: center;
		width: 112px;
		height: 112px;
		border-radius: 50%;
		background: var(--surface);
		box-shadow: 0 6px 0 rgb(0 0 0 / 0.1);
		rotate: 8deg;
	}

	.sheet {
		position: relative;
		display: grid;
		justify-items: center;
		gap: 12px;
		padding: 34px 20px 24px;
		border-radius: 36px 36px 0 0;
		background: var(--surface);
		text-align: center;
	}

	h2 {
		margin: 0;
		font: 900 2rem/1.02 var(--type-display);
		text-wrap: balance;
	}

	p {
		margin: 0 0 4px;
		color: var(--ink-soft);
		font: 500 1.0625rem/1.4 var(--type-body);
	}

	.sheet > :global(:last-child) {
		margin-top: 10px;
	}
</style>
