<script lang="ts">
	import type { Snippet } from 'svelte';
	import ObjectIcon from '../brand/icons/ObjectIcon.svelte';
	import type { ObjectName } from '../brand/icons/objects.ts';

	let {
		active = false,
		object,
		onclick,
		children
	}: { active?: boolean; object?: ObjectName | undefined; onclick?: () => void; children: Snippet } = $props();
</script>

<button type="button" class={['chip', active && 'active']} aria-pressed={active} {onclick}>
	{#if object}<ObjectIcon name={object} size={22} />{/if}
	{@render children()}
</button>

<style>
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		min-height: 42px;
		margin-bottom: 3px;
		padding: 0 15px;
		border: 0;
		border-radius: var(--radius-full);
		background: var(--surface);
		box-shadow:
			inset 0 0 0 2px var(--line),
			0 3px 0 var(--line);
		color: var(--ink-soft);
		font: 700 0.9375rem/1 var(--type-display);
		white-space: nowrap;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 90ms ease-out,
			box-shadow 90ms ease-out;
	}

	.active {
		background: var(--hero-soft);
		box-shadow:
			inset 0 0 0 2px var(--hero-line),
			0 3px 0 var(--hero-line);
		color: var(--hero-text);
	}

	.chip:active {
		transform: translateY(3px);
		box-shadow: inset 0 0 0 2px var(--line);
	}

	.chip:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 3px;
	}
</style>
