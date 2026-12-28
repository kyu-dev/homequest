<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ItemIconName } from '../brand/icons/objects.ts';
	import ItemIcon from '../brand/icons/ItemIcon.svelte';
	import Glyph from '../brand/icons/Glyph.svelte';
	import Button from './Button.svelte';
	import Progress from './Progress.svelte';

	let {
		title,
		object,
		cost,
		balance,
		pinned = false,
		detail,
		href,
		corner,
		action,
		onredeem
	}: {
		title: string;
		object: ItemIconName;
		cost: number;
		balance: number;
		pinned?: boolean;
		detail?: string;
		href?: string;
		corner?: Snippet;
		action?: Snippet;
		onredeem?: () => void;
	} = $props();

	const ready = $derived(balance >= cost);
</script>

<article class={['reward', ready && 'ready']}>
	<div class="stub"><ItemIcon icon={object} size={62} /></div>
	<div class="body">
		<div class="head">
			<h3>
				{#if href}<a {href}>{title}</a>{:else}{title}{/if}
			</h3>
			{@render corner?.()}
		</div>
		{#if detail}<p class="detail">{detail}</p>{/if}
		{#if pinned}
			<p class="pin"><Glyph name="pin" size={16} weight={2.8} tinted />Objectif commun</p>
		{/if}
		{#if ready}
			{#if action}
				{@render action()}
			{:else}
				<Button variant="spark" size="s" block onclick={onredeem}>Débloquer pour {cost}</Button>
			{/if}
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
		mask:
			radial-gradient(circle var(--notch) at 100% 0, #0000 98%, #000) 0 0 / 100% 51% no-repeat,
			radial-gradient(circle var(--notch) at 100% 100%, #0000 98%, #000) 0 100% / 100% 51% no-repeat;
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
		mask:
			radial-gradient(circle var(--notch) at 0 0, #0000 98%, #000) 0 0 / 100% 51% no-repeat,
			radial-gradient(circle var(--notch) at 0 100%, #0000 98%, #000) 0 100% / 100% 51% no-repeat;
	}

	h3 {
		margin: 0;
		color: var(--ink);
		font: 700 1.1875rem/1.2 var(--type-display);
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
		color: var(--ink-soft);
		font: 600 0.875rem/1.2 var(--type-body);
	}

	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 8px;
	}

	a {
		color: inherit;
		text-decoration: none;
	}

	a:focus-visible {
		border-radius: 6px;
		outline: 3px solid var(--hero-line);
	}

	.detail {
		margin-top: -6px;
		line-height: 1.35;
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
