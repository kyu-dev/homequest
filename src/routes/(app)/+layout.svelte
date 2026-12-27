<script lang="ts">
	import BottomNav from '#lib/components/BottomNav.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<div class="mx-auto min-h-dvh max-w-md px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)]">
	<header class="mb-4 flex items-center gap-2">
		<a href="/members" class="flex min-w-0 items-center gap-2 rounded-2xl py-1 pr-2" aria-label="Changer de profil ou gérer les membres">
			<span class="grid size-10 shrink-0 place-items-center rounded-full text-2xl" style:background-color="{data.member.color}33">
				{data.member.avatarEmoji}
			</span>
			<span class="truncate text-sm font-extrabold text-charcoal-soft">{data.household.name}</span>
		</a>
		<div class="ml-auto flex items-center gap-2">
			<span class="chip border-peach-100 bg-peach-100 text-peach-600" title="Streak du foyer">🔥 {data.household.streak}</span>
			<span class="chip border-honey-100 bg-honey-100 text-honey-600" title="Cagnotte commune">✨ {data.household.pointsBalance}</span>
		</div>
	</header>

	{@render children()}
</div>

<BottomNav />
