<svelte:options namespace="svg" />

<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		d,
		fill,
		shade,
		shift = [-9, -13],
		rim = 0.75,
		rimWidth = 7,
		children
	}: {
		d: string;
		fill: string;
		shade?: string | undefined;
		shift?: [number, number];
		rim?: number | undefined;
		rimWidth?: number;
		children?: Snippet;
	} = $props();

	const uid = $props.id();
</script>

<clipPath id="{uid}-clip"><path {d} /></clipPath>
{#if rim > 0}
	<linearGradient id="{uid}-rim" x1="0.35" y1="0" x2="0.6" y2="1">
		<stop offset="0" stop-color="#fff" stop-opacity={rim} />
		<stop offset="0.5" stop-color="#fff" stop-opacity="0" />
	</linearGradient>
{/if}
<path {d} {fill} />
<g clip-path="url(#{uid}-clip)">
	{#if shade}
		<path
			d="M-600-600H1000V1000H-600Z{d}"
			fill={shade}
			fill-rule="evenodd"
			transform="translate({shift[0]} {shift[1]})"
		/>
	{/if}
	{@render children?.()}
	{#if rim > 0}
		<path {d} fill="none" stroke="url(#{uid}-rim)" stroke-width={rimWidth} />
	{/if}
</g>
