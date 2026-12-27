<script lang="ts">
	import BottomNav from '#lib/components/BottomNav.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<div class="mx-auto min-h-dvh max-w-md overflow-x-clip px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[calc(env(safe-area-inset-bottom)+7rem)]">
	<header class="mb-5 flex items-center gap-2">
		<a href="/members" class="flex min-w-0 items-center gap-2.5 rounded-full bg-white/70 py-1 pr-3 pl-1 shadow-(--shadow-soft)" aria-label="Changer de profil ou gérer les membres">
			<span class="grid size-10 shrink-0 place-items-center rounded-full text-2xl ring-2 ring-white" style:background-color="{data.member.color}40">
				{data.member.avatarEmoji}
			</span>
			<span class="min-w-0 leading-tight">
				<span class="block truncate text-sm font-black">{data.member.name}</span>
				<span class="block truncate text-[11px] font-bold text-charcoal-soft">{data.household.name}</span>
			</span>
		</a>
		<div class="ml-auto flex shrink-0 items-center gap-1.5">
			<span class="flex h-10 items-center gap-1 rounded-full bg-peach-100 px-3 text-sm font-black text-peach-600 shadow-[inset_0_-2px_0_rgb(217_112_79/0.15)]" title="Streak du foyer">
				🔥 {data.household.streak}
			</span>
			<span class="flex h-10 items-center gap-1 rounded-full bg-honey-100 px-3 text-sm font-black text-honey-600 shadow-[inset_0_-2px_0_rgb(201_143_28/0.18)]" title="Cagnotte commune">
				✨ {data.household.pointsBalance}
			</span>
		</div>
	</header>

	{@render children()}
</div>

<BottomNav />
