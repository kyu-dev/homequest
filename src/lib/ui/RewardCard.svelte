<script lang="ts">
	import type { ObjectName } from '../brand/icons/objects.ts';
	import ObjectIcon from '../brand/icons/ObjectIcon.svelte';
	import Glyph from '../brand/icons/Glyph.svelte';
	import Button from './Button.svelte';
	import Progress from './Progress.svelte';

	let {
		title,
		object,
		cost,
		balance,
		pinned = false,
		onredeem
	}: { title: string; object: ObjectName; cost: number; balance: number; pinned?: boolean; onredeem?: () => void } = $props();

	const ready = $derived(balance >= cost);
</script>

<article class={['reward', ready && 'ready']}>
	<div class="stub"><ObjectIcon name={object} size={62} /></div>
	<div class="body">
		<h3>{title}</h3>
		{#if pinned}<p class="pin"><Glyph name="pin" size={16} weight={2.8} tinted />Objectif commun</p>{/if}
		{#if ready}
			<Button variant="spark" size="s" block onclick={onredeem}>Débloquer pour {cost}</Button>
		{:else}
			<Progress value={balance} max={cost} tone="spark" label="Progression vers {title}" />
			<p class="count"><b>{balance}</b> / {cost}<span>encore {cost - balance}</span></p>
		{/if}
	</div>
</article>

<style>
	.reward {
		--notch: 10px;

		display: grid;
		grid-template-columns: 104px minmax(0, 1fr);
	}

	.stub,
	.body {
		border-radius: var(--radius-l);
		background: var(--surface);
	}

	.stub {
		display: grid;
		place-items: center;
		border-top-right-radius: 0;
		border-bottom-right-radius: 0;
		background: var(--spark-soft);
		mask: radial-gradient(circle var(--notch) at 100% 0, #0000 98%, #000) 0 0 / 100% 51% no-repeat, radial-gradient(circle var(--notch) at 100% 100%, #0000 98%, #000) 0 100% / 100% 51% no-repeat;
	}

	.body {
		display: grid;
		align-content: center;
		gap: 10px;
		min-height: 118px;
		padding: 14px 18px 14px 20px;
		border-left: 3px dashed var(--line-strong);
		border-top-left-radius: 0;
		border-bottom-left-radius: 0;
		mask: radial-gradient(circle var(--notch) at 0 0, #0000 98%, #000) 0 0 / 100% 51% no-repeat, radial-gradient(circle var(--notch) at 0 100%, #0000 98%, #000) 0 100% / 100% 51% no-repeat;
	}

	h3 {
		margin: 0;
		color: var(--ink);
		font: 700 1.1875rem/1.2 var(--type-display);
	}

	p {
		margin: 0;
		color: var(--ink-soft);
		font: 600 0.875rem/1.2 var(--type-body);
	}

	.pin {
		display: flex;
		align-items: center;
		gap: 5px;
		margin-top: -5px;
		color: var(--hero-text);
	}

	.count {
		display: flex;
		gap: 4px;
		font-variant-numeric: tabular-nums;
	}

	.count b {
		color: var(--spark-text);
	}

	.count span {
		margin-left: auto;
	}
</style>
