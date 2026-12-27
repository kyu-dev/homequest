<script lang="ts">
	import type { Snippet } from 'svelte';
	import ObjectIcon from '../brand/icons/ObjectIcon.svelte';
	import type { ObjectName } from '../brand/icons/objects.ts';

	let {
		tone = 'neutral',
		object,
		size = 'm',
		title,
		children
	}: {
		tone?: 'neutral' | 'hero' | 'flame' | 'spark' | 'good' | 'alert';
		object?: ObjectName;
		size?: 's' | 'm';
		title?: string;
		children: Snippet;
	} = $props();
</script>

<span class={['pill', tone, size]} {title}>
	{#if object}<ObjectIcon name={object} size={size === 's' ? 15 : 20} />{/if}
	{@render children()}
</span>

<style>
	.pill {
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		gap: 6px;
		min-height: 36px;
		padding: 0 13px 0 10px;
		border-radius: var(--radius-full);
		background: var(--sunken);
		color: var(--ink-soft);
		font: 800 1rem/1 var(--type-display);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.s {
		gap: 4px;
		min-height: 26px;
		padding: 0 10px 0 8px;
		font-size: 0.8125rem;
	}

	.hero {
		background: var(--hero-soft);
		color: var(--hero-text);
	}

	.flame {
		background: var(--flame-soft);
		color: var(--flame-text);
	}

	.spark {
		background: var(--spark-soft);
		color: var(--spark-text);
	}

	.good {
		background: var(--good-soft);
		color: var(--good-text);
	}

	.alert {
		background: var(--alert-soft);
		color: var(--alert-text);
	}
</style>
