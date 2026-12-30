<script lang="ts">
	import { page } from '$app/state';
	import type { GlyphName } from '#lib/brand/icons/glyphs.ts';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { matchAppIcon } from '#lib/native/app-icon.ts';
	import MainNav from '#lib/ui/MainNav.svelte';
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

<div class="page">
	<div class="content">{@render children()}</div>
</div>
<div class="nav">
	<div class="brand"><Wordmark height={24} /></div>
	<MainNav items={tabs} {current} sidebar />
</div>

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

	.brand {
		display: none;
	}

	@media (min-width: 768px) {
		.page {
			padding-left: var(--sidebar);
		}

		.content {
			max-width: 960px;
			padding-bottom: 0;
		}

		.nav {
			top: 0;
			right: auto;
			width: var(--sidebar);
			padding: calc(env(safe-area-inset-top) + 28px) 12px 28px calc(env(safe-area-inset-left) + 12px);
			border-right: 2px solid var(--line);
			background: var(--surface);
		}
	}

	@media (min-width: 1024px) {
		.brand {
			display: block;
			padding: 0 12px 28px;
		}
	}
</style>
