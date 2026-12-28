<script lang="ts">
	import { page } from '$app/state';
	import type { GlyphName } from '#lib/brand/icons/glyphs.ts';
	import { matchAppIcon } from '#lib/native/app-icon.ts';
	import BottomNav from '#lib/ui/BottomNav.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const tabs: { id: string; href: string; label: string; glyph: GlyphName }[] = [
		{ id: 'today', href: '/', label: 'Accueil', glyph: 'home' },
		{ id: 'tasks', href: '/tasks', label: 'Tâches', glyph: 'tasks' },
		{ id: 'rewards', href: '/rewards', label: 'Cagnotte', glyph: 'gift' },
		{ id: 'history', href: '/history', label: 'Journal', glyph: 'history' },
		{ id: 'members', href: '/members', label: 'Foyer', glyph: 'couple' }
	];

	const current = $derived(
		tabs.find((tab) => tab.href !== '/' && page.url.pathname.startsWith(tab.href))?.id ?? 'today'
	);

	$effect(() => void matchAppIcon(data.mascot));
</script>

<div class="content">{@render children()}</div>
<div class="nav"><BottomNav items={tabs} {current} /></div>

<style>
	.content {
		max-width: 480px;
		min-height: 100dvh;
		margin: 0 auto;
		padding-bottom: calc(env(safe-area-inset-bottom) + 74px);
	}

	.nav {
		position: fixed;
		z-index: 30;
		right: 0;
		bottom: 0;
		left: 0;
	}
</style>
