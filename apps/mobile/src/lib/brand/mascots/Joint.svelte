<svelte:options namespace="svg" />

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Point } from './geometry.ts';

	let {
		at,
		rotate = 0,
		motion,
		children
	}: { at: Point; rotate?: number; motion?: string | undefined; children: Snippet } = $props();
</script>

<g class="joint" style:transform-origin="{at[0]}px {at[1]}px" style:transform="rotate({rotate}deg)">
	<g class={motion} style:transform-origin="{at[0]}px {at[1]}px">
		{@render children()}
	</g>
</g>

<style>
	.joint {
		transition: transform 480ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@media (prefers-reduced-motion: reduce) {
		.joint {
			transition: none;
		}
	}
</style>
