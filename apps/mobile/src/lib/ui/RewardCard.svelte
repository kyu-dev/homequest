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
		href,
		editable = false,
		corner,
		action
	}: {
		title: string;
		object: ItemIconName;
		cost: number;
		balance: number;
		pinned?: boolean;
		href?: string;
		editable?: boolean;
		corner?: Snippet;
		action?: Snippet;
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
			{#if editable}<Glyph name="edit" size={22} weight={2.5} />{/if}
			{#if corner}<span class="raised">{@render corner()}</span>{/if}
		</div>
		{#if pinned}
			<p class="pin"><Glyph name="pin" size={16} weight={2.8} tinted />Objectif commun</p>
		{/if}
		{#if ready}
			<div class="raised">
				{#if action}
					{@render action()}
				{:else}
					<Button variant="spark" size="s" block>Débloquer pour {cost}</Button>
				{/if}
			</div>
		{:else}
			<Progress value={balance} max={cost} tone="spark" label="Progression vers {title}" />
			<p class="count"><b>{balance}</b> / {cost}<span>encore {cost - balance}</span></p>
		{/if}
	</div>
</article>

<style>
	.reward {
		--notch: 10px;

		position: relative;
		display: grid;
		grid-template-columns: 104px minmax(0, 1fr);
		isolation: isolate;
		transition: transform 90ms ease-out;
	}

	.reward:has(a:active) {
		transform: translateY(var(--edge));
	}

	.reward::before,
	.reward::after {
		content: '';
		z-index: -1;
		grid-row: 1;
		border-radius: var(--radius-l);
	}

	.reward::before {
		grid-column: 1;
		border-top-right-radius: 0;
		border-bottom-right-radius: 0;
		background: var(--spark-soft);
		mask:
			radial-gradient(circle var(--notch) at 100% 0, #0000 98%, #000) 0 0 / 100% 51% no-repeat,
			radial-gradient(circle var(--notch) at 100% 100%, #0000 98%, #000) 0 100% / 100% 51% no-repeat;
	}

	.reward::after {
		grid-column: 2;
		border-left: 3px dashed var(--line-strong);
		border-top-left-radius: 0;
		border-bottom-left-radius: 0;
		background: var(--surface);
		mask:
			radial-gradient(circle var(--notch) at 0 0, #0000 98%, #000) 0 0 / 100% 51% no-repeat,
			radial-gradient(circle var(--notch) at 0 100%, #0000 98%, #000) 0 100% / 100% 51% no-repeat;
	}

	.stub,
	.body {
		display: grid;
		grid-row: 1;
		align-content: center;
	}

	.stub {
		grid-column: 1;
		justify-items: center;
	}

	.body {
		grid-column: 2;
		gap: 10px;
		min-height: 118px;
		padding: 14px 18px 14px 23px;
	}

	h3 {
		flex: 1;
		min-width: 0;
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
		gap: 14px;
		color: var(--ink-soft);
	}

	.raised {
		position: relative;
		z-index: 1;
	}

	a {
		color: inherit;
		text-decoration: none;
		-webkit-tap-highlight-color: transparent;
	}

	a::after {
		content: '';
		position: absolute;
		inset: 0;
	}

	a:focus-visible {
		border-radius: 6px;
		outline: 3px solid var(--hero-line);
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
