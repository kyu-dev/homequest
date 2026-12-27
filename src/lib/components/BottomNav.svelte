<script lang="ts">
	import { page } from '$app/state';

	const tabs = [
		{ href: '/', label: "Aujourd'hui", icon: '☀️' },
		{ href: '/tasks', label: 'Tâches', icon: '📋' },
		{ href: '/rewards', label: 'Récompenses', icon: '🎁' },
		{ href: '/history', label: 'Historique', icon: '📜' }
	];

	function isActive(href: string) {
		return href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
	}
</script>

<nav class="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
	<ul class="pointer-events-auto mx-auto grid max-w-md grid-cols-4 gap-1 rounded-[1.75rem] border border-cream-200/80 bg-white/95 p-1.5 shadow-(--shadow-float) backdrop-blur-xl">
		{#each tabs as tab (tab.href)}
			{const active = $derived(isActive(tab.href))}
			<li>
				<a
					href={tab.href}
					class={[
						'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[1.35rem] text-[11px] font-extrabold transition-colors active:scale-95',
						active ? 'bg-lavender-100 text-lavender-600' : 'text-charcoal-soft'
					]}
					aria-current={active ? 'page' : undefined}
				>
					<span class={['text-[1.35rem] leading-none transition-transform duration-300', active && '-translate-y-0.5 scale-110']}>{tab.icon}</span>
					<span class="max-w-full truncate px-1">{tab.label}</span>
				</a>
			</li>
		{/each}
	</ul>
</nav>
