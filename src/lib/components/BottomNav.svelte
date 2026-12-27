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

<nav class="fixed inset-x-0 bottom-0 z-30 border-t-2 border-cream-200 bg-cream-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
	<ul class="mx-auto grid max-w-md grid-cols-4">
		{#each tabs as tab (tab.href)}
			{const active = $derived(isActive(tab.href))}
			<li>
				<a
					href={tab.href}
					class={['flex flex-col items-center gap-0.5 py-2 text-[11px] font-extrabold', active ? 'text-sage-600' : 'text-charcoal-soft']}
					aria-current={active ? 'page' : undefined}
				>
					<span class={['grid h-8 w-12 place-items-center rounded-xl text-xl transition-colors', active && 'bg-sage-100']}>{tab.icon}</span>
					{tab.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>
