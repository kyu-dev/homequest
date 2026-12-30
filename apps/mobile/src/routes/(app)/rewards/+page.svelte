<script lang="ts">
	import { findMascot } from '#lib/brand/roster.ts';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import BoostSection from '#lib/components/BoostSection.svelte';
	import CelebrationOverlay from '#lib/components/CelebrationOverlay.svelte';
	import { createPotActions } from '#lib/components/pot-actions.svelte.ts';
	import PotReward from '#lib/components/PotReward.svelte';
	import QuestSection from '#lib/components/QuestSection.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Pill from '#lib/ui/Pill.svelte';
	import StreakWeek from '#lib/ui/StreakWeek.svelte';
	import Tile from '#lib/ui/Tile.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const pot = createPotActions();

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
		<div class="column">
			<BoostSection
				boosts={data.boosts}
				today={data.today}
				timezone={data.household.timezone}
				stopping={pot.stopBoost.pending}
				onstop={pot.stopBoost.run}
			/>

			<QuestSection
				quests={data.activeQuests}
				mascot={mascot.name}
				pendingId={pot.pendingId}
				onadvance={pot.advance.run}
				onremove={pot.removeQuest.run}
			/>

			{#if data.completedQuests.length > 0}
				<section class="stack">
					<h2 class="section-title">Quêtes réussies</h2>
					<ul class="won">
						{#each data.completedQuests as quest (quest.id)}
							<li>
								<Tile object={quest.icon} size={42} tone="hero" />
								<b>{quest.title}</b>
								<Pill size="s" tone="spark" object="spark">+{quest.bonusPoints}</Pill>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
		</div>
	</div>
</div>

<CelebrationOverlay win={pot.win} {mascot} {balance} onclose={pot.dismissWin} />

<style>
	.won {
		display: grid;
		gap: 12px;
		padding: 14px;
		border-radius: var(--radius-l);
		background: var(--sunken);
	}

	.won li {
		display: flex;
		align-items: center;
		gap: 12px;
		min-width: 0;
	}

	.won b {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		font: 700 1rem/1.2 var(--type-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
