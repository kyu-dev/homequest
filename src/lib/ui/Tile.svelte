<script lang="ts">
	import ObjectIcon from '../brand/icons/ObjectIcon.svelte';
	import type { ObjectName } from '../brand/icons/objects.ts';

	let { object, size = 56, tone = 'neutral' }: { object: ObjectName; size?: number; tone?: 'neutral' | 'plain' | 'hero' | 'spark' | 'flame' } = $props();
</script>

<span class={['slot', tone]} style:width="{size}px" style:height="{size}px" style:border-radius="{size * 0.32}px">
	<ObjectIcon name={object} size={size * 0.68} />
</span>

<style>
	.slot {
		display: grid;
		flex-shrink: 0;
		place-items: center;
		background: var(--sunken);
	}

	.plain {
		background: var(--surface);
	}

	.hero {
		background: var(--hero-soft);
	}

	.spark {
		background: var(--spark-soft);
	}

	.flame {
		background: var(--flame-soft);
	}
</style>
