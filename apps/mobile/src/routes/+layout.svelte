<script lang="ts">
	import { page } from '$app/state';
	import { DEFAULT_MASCOT } from '@homequest/domain';
	import { canvasColors, portraits } from '#lib/brand/portraits.ts';
	import { applyLook } from '#lib/look.ts';
	import './layout.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const scenicRoutes = ['/(app)', '/(app)/members/mascot', '/welcome', '/welcome/household', '/join/[token]'];

	const mascot = $derived(page.data.mascot ?? DEFAULT_MASCOT);
	const scenic = $derived(scenicRoutes.includes(page.route.id ?? ''));

	$effect(() => applyLook(mascot));
</script>

<svelte:head>
	<title>HomeQuest</title>
	<meta
		name="theme-color"
		media="(prefers-color-scheme: light)"
		content={scenic ? portraits[mascot].from : canvasColors[mascot].light}
	/>
	<meta
		name="theme-color"
		media="(prefers-color-scheme: dark)"
		content={scenic ? portraits[mascot].from : canvasColors[mascot].dark}
	/>
	<link rel="icon" type="image/png" sizes="192x192" href="/icons/{mascot}-any-192.png" />
	<link rel="apple-touch-icon" href="/icons/{mascot}-apple-180.png" />
	<link rel="manifest" href="/manifests/{mascot}.webmanifest" />
</svelte:head>

{@render children()}
