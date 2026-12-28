<script lang="ts">
	import type { Snippet } from 'svelte';
	import ItemIcon from '../brand/icons/ItemIcon.svelte';
	import type { ItemIconName } from '../brand/icons/objects.ts';
	import Mascot from '../brand/mascots/Mascot.svelte';
	import type { MascotName } from '../brand/mascots/types.ts';
	import Pill from './Pill.svelte';

	let {
		mascot,
		object,
		title,
		text,
		note,
		children
	}: { mascot: MascotName; object: ItemIconName; title: string; text: string; note: string; children: Snippet } =
		$props();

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
		<Mascot name={mascot} mood="love" size={280} />
		<span class="prize"><ItemIcon icon={object} size={76} /></span>
	</div>

	<div class="sheet">
		<h2>{title}</h2>
		<p>{text}</p>
		<Pill tone="spark" object="spark">{note}</Pill>
		{@render children()}
	</div>
</div>

<style>
	.page {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: flex-end;
		min-height: 100%;
		overflow: hidden;
		background: linear-gradient(var(--scene-from), var(--scene-to));
	}

	.rays {
		position: absolute;
		bottom: 440px;
		left: 50%;
		width: 1100px;
		height: 1100px;
		transform: translate(-50%, 50%);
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
		width: 100%;
		max-width: 362px;
		margin: 0 auto 26px;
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
		width: 100%;
		max-width: 480px;
		margin: 0 auto;
		padding: 34px 20px calc(24px + env(safe-area-inset-bottom));
		border-radius: 36px 36px 0 0;
		background: var(--surface);
		text-align: center;
	}

	h2 {
		margin: 0;
		color: var(--ink);
		font: 900 2rem/1.02 var(--type-display);
		text-wrap: balance;
		overflow-wrap: anywhere;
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
