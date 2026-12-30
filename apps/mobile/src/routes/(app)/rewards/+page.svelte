<script lang="ts">
	import { findMascot } from '#lib/brand/roster.ts';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import { createCelebration } from '#lib/components/celebration.svelte.ts';
	import CelebrationOverlay from '#lib/components/CelebrationOverlay.svelte';
	import { createPotActions } from '#lib/components/pot-actions.svelte.ts';
	import PotReward from '#lib/components/PotReward.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import StreakWeek from '#lib/ui/StreakWeek.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const celebration = createCelebration();
	const pot = createPotActions(celebration);

	const mascot = $derived(findMascot(data.mascot));
	const balance = $derived(data.household.pointsBalance);
</script>

<svelte:head>
	<title>Cagnotte · HomeQuest</title>
</svelte:head>

<div class="app-screen wide">
	<AppHeader {data} />
	<h1 class="sr-only">Cagnotte</h1>
	<div class="columns">
		<div class="column">
			<StreakWeek count={data.household.streak} done={data.week.done} today={data.week.today} />
		</div>
		<div class="column">
			{#if pot.failure}<Notice>{pot.failure}</Notice>{/if}

			<section class="stack">
				<header class="flex items-center justify-between gap-3">
					<h2 class="section-title">Récompenses</h2>
					{#if data.rewards.length > 0}
						<Button href="/rewards/new" size="s" variant="secondary" glyph="plus">Récompense</Button>
					{/if}
				</header>
				{#each data.rewards as reward (reward.id)}
					<PotReward
						{reward}
						{balance}
						redeeming={pot.pendingId === reward.id}
						pinning={pot.togglePin.pending}
						onredeem={pot.redeem.run}
						onpin={pot.togglePin.run}
					/>
				{:else}
					<EmptyState
						mascot={mascot.name}
						title="Vous économisez pour quoi ?"
						text="Soirée pizza, grasse mat’, week-end… Vos points servent à ça."
					>
						<Button href="/rewards/new" glyph="plus">Créer une récompense</Button>
					</EmptyState>
				{/each}
			</section>
		</div>
	</div>
</div>

<CelebrationOverlay win={celebration.win} {mascot} {balance} onclose={celebration.dismiss} />
