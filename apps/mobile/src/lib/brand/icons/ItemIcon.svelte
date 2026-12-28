<script lang="ts">
	import ObjectIcon from './ObjectIcon.svelte';
	import { toObjectName, type ItemIconName } from './objects.ts';

	let { icon, size = 40 }: { icon: ItemIconName; size?: number } = $props();

	const object = $derived(toObjectName(icon));
</script>

{#if object}
	<ObjectIcon name={object} {size} />
{:else}
	<span
		class="emoji"
		style:font-size="{size * 0.8}px"
		style:width="{size}px"
		style:height="{size}px"
		aria-hidden="true"
	>
		{icon}
	</span>
{/if}

<style>
	.emoji {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		line-height: 1;
	}
</style>
