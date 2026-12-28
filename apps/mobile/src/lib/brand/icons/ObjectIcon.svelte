<script lang="ts">
	import Volume from '../mascots/Volume.svelte';
	import { objects, type ObjectName } from './objects.ts';

	let { name, size = 40, class: className }: { name: ObjectName; size?: number; class?: string } = $props();

	const drawing = $derived(objects[name]);
</script>

<svg viewBox="0 0 64 64" width={size} height={size} class={['object', className]} aria-hidden="true">
	<g
		transform={
			drawing.turn ? `rotate(${drawing.turn} 32 32) translate(32 32) scale(0.94) translate(-32 -32)` : undefined
		}
	>
		{#each drawing.layers as layer, index (index)}
			{#if 'line' in layer}
				<path
					d={layer.line}
					fill="none"
					stroke={layer.color}
					stroke-width={layer.width}
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			{:else if layer.flat}
				<path d={layer.d} fill={layer.fill} />
			{:else}
				<Volume d={layer.d} fill={layer.fill} shade={layer.shade} shift={[-2, -2.6]} rim={layer.rim} rimWidth={3} />
			{/if}
		{/each}
	</g>
</svg>

<style>
	.object {
		display: block;
		flex-shrink: 0;
		overflow: visible;
	}
</style>
