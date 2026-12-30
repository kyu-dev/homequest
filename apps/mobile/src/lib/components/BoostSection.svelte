<script lang="ts">
	import type { Boost } from '@homequest/domain';
	import BoostCard from '#lib/ui/BoostCard.svelte';
	import Button from '#lib/ui/Button.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import { boostDetail } from './boost-detail.ts';

	let {
		boosts,
		today,
		timezone,
		stopping = false,
		onstop
	}: {
		boosts: Boost[];
		today: string;
		timezone: string;
		stopping?: boolean;
		onstop: (id: string) => void;
	} = $props();
</script>

<section class="stack">
	<header class="flex items-center justify-between gap-3">
		<h2 class="section-title">Bonus du moment</h2>
		<Button href="/rewards/boosts/new" size="s" variant="secondary" glyph="plus">Bonus</Button>
	</header>
	{#each boosts as boost (boost.id)}
		<BoostCard
			title={boost.title}
			object={boost.icon}
			multiplier={boost.multiplier}
			detail={boostDetail(boost, today, timezone)}
		>
			{#snippet corner()}
				<IconButton
					tone="quiet"
					glyph="close"
					disabled={stopping}
					label="Arrêter le bonus « {boost.title} »"
					onclick={() => onstop(boost.id)}
				/>
			{/snippet}
		</BoostCard>
	{:else}
		<p class="soft-text mx-1">
			Un coup de boost limité dans le temps, comme « points ×2 pour les tâches faites avant 18 h ».
		</p>
	{/each}
</section>
