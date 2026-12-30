<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { formatUntil } from '@homequest/domain';
	import { fade } from 'svelte/transition';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, send } from '#lib/api/client.ts';
	import { findMascot } from '#lib/brand/roster.ts';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import { successFeedback } from '#lib/native/haptics.ts';
	import BoostCard from '#lib/ui/BoostCard.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Celebration from '#lib/ui/Celebration.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Pill from '#lib/ui/Pill.svelte';
	import QuestCard from '#lib/ui/QuestCard.svelte';
	import RewardCard from '#lib/ui/RewardCard.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import StreakWeek from '#lib/ui/StreakWeek.svelte';
	import Tile from '#lib/ui/Tile.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type CelebrationData = { kind: 'reward' | 'quest'; icon: string; title: string; points: number };

	let celebration = $state<CelebrationData | null>(null);
	let removing = $state<{ id: string; title: string } | null>(null);
	let sheetOpen = $state(false);
	let pendingId = $state<string | null>(null);

	const mascot = $derived(findMascot(data.mascot));
	const balance = $derived(data.household.pointsBalance);

	async function whilePending(id: string, change: () => Promise<CelebrationData | null>) {
		pendingId = id;
		try {
			const earned = await change();
			await refreshAll();
			if (!earned) return;
			celebration = earned;
			void successFeedback();
		} finally {
			pendingId = null;
		}
	}

	const redeem = createAction(({ id, lastRedemptionId }: { id: string; lastRedemptionId: string | null }) =>
		whilePending(id, async () => {
			const { debited, ...reward } = await send(
				api.rewards[':id'].redeem.$post({ param: { id }, json: { lastRedemptionId } })
			);
			return debited ? { kind: 'reward', ...reward } : null;
		})
	);

	const advance = createAction(({ id, currentCount }: { id: string; currentCount: number }) =>
		whilePending(id, async () => {
			const { completed } = await send(
				api.rewards.quests[':id'].advance.$post({ param: { id }, json: { currentCount } })
			);
			return completed && { kind: 'quest', ...completed };
		})
	);

	const togglePin = createAction(async (reward: { id: string; pinned: boolean }) => {
		await send(api.rewards[':id'].pin.$put({ param: { id: reward.id }, json: { pinned: !reward.pinned } }));
		await refreshAll();
	});

	const removeQuest = createAction(async (id: string) => {
		sheetOpen = false;
		await send(api.rewards.quests[':id'].$delete({ param: { id } }));
		await refreshAll();
	});

	const stopBoost = createAction(async (id: string) => {
		await send(api.boosts[':id'].$delete({ param: { id } }));
		await refreshAll();
	});

	const failure = $derived(redeem.error ?? advance.error ?? togglePin.error ?? removeQuest.error ?? stopBoost.error);

	function askRemoval(quest: { id: string; title: string }) {
		removing = quest;
		sheetOpen = true;
	}
</script>

<svelte:head>
	<title>Cagnotte · HomeQuest</title>
</svelte:head>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (celebration = null)} />

<div class="app-screen">
	<AppHeader {data} />
	<h1 class="sr-only">Cagnotte</h1>
	<StreakWeek count={data.household.streak} done={data.week.done} today={data.week.today} />

	{#if failure}<Notice>{failure}</Notice>{/if}

	<section class="stack">
		<header class="flex items-center justify-between gap-3">
			<h2 class="section-title">Récompenses</h2>
			{#if data.rewards.length > 0}
				<Button href="/rewards/new" size="s" variant="secondary" glyph="plus">Récompense</Button>
			{/if}
		</header>
		{#each data.rewards as reward (reward.id)}
			<RewardCard
				title={reward.title}
				detail={reward.description}
				object={reward.icon}
				cost={reward.costPoints}
				{balance}
				pinned={reward.pinned}
				href="/rewards/{reward.id}"
			>
				{#snippet corner()}
					<IconButton
						tone="quiet"
						glyph="pin"
						pressed={reward.pinned}
						disabled={togglePin.pending}
						label="Épingler « {reward.title} » comme objectif"
						onclick={() => togglePin.run(reward)}
					/>
				{/snippet}
				{#snippet action()}
					<Button variant="spark" size="s" block loading={pendingId === reward.id} onclick={() => redeem.run(reward)}>
						Débloquer pour {reward.costPoints}
					</Button>
				{/snippet}
			</RewardCard>
		{:else}
			<EmptyState
				mascot={mascot.name}
				title="Vous économisez pour quoi ?"
				text="Soirée pizza, grasse mat’, week-end… Vos points servent à ça."
			>
				<Button href="/rewards/new" glyph="plus">Créer une récompense</Button>
			</EmptyState>
		{/each}
	</section>

	<section class="stack">
		<header class="flex items-center justify-between gap-3">
			<h2 class="section-title">Bonus du moment</h2>
			<Button href="/rewards/boosts/new" size="s" variant="secondary" glyph="plus">Bonus</Button>
		</header>
		{#each data.boosts as boost (boost.id)}
			<BoostCard
				title={boost.title}
				object={boost.icon}
				multiplier={boost.multiplier}
				detail="{boost.room ?? 'Toute la maison'}, jusqu’à {formatUntil(
					new Date(boost.endsAt),
					data.today,
					data.household.timezone
				)}"
			>
				{#snippet corner()}
					<IconButton
						tone="quiet"
						glyph="close"
						disabled={stopBoost.pending}
						label="Arrêter le bonus « {boost.title} »"
						onclick={() => stopBoost.run(boost.id)}
					/>
				{/snippet}
			</BoostCard>
		{:else}
			<p class="soft-text mx-1">
				Un coup de boost limité dans le temps, comme « points ×2 pour les tâches faites avant 18 h ».
			</p>
		{/each}
	</section>

	<section class="stack">
		<header class="flex items-center justify-between gap-3">
			<h2 class="section-title">Quêtes</h2>
			<Button href="/rewards/quests/new" size="s" variant="secondary" glyph="plus">Quête</Button>
		</header>
		{#each data.activeQuests as quest (quest.id)}
			<QuestCard
				title={quest.title}
				detail={quest.description}
				object={quest.icon}
				current={quest.currentCount}
				target={quest.targetCount}
				bonus={quest.bonusPoints}
			>
				{#snippet corner()}
					<IconButton
						tone="quiet"
						glyph="trash"
						label="Abandonner « {quest.title} »"
						onclick={() => askRemoval(quest)}
					/>
				{/snippet}
				{#snippet action()}
					<Button size="s" glyph="plus" loading={pendingId === quest.id} onclick={() => advance.run(quest)}>1</Button>
				{/snippet}
			</QuestCard>
		{:else}
			<p class="soft-text mx-1">
				Un défi à relever à deux, comme « 5 lessives cette semaine », avec un bonus de points à la clé.
			</p>
		{/each}
	</section>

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

<Sheet
	bind:open={sheetOpen}
	mascot={mascot.name}
	title="Abandonner « {removing?.title} » ?"
	text="L’avancement de la quête sera perdu, vos points restent."
>
	<Button variant="danger" size="l" block onclick={() => removing && removeQuest.run(removing.id)}>
		Abandonner la quête
	</Button>
	<Button variant="ghost" block onclick={() => (sheetOpen = false)}>Non, on continue</Button>
</Sheet>

{#if celebration}
	<div
		class="celebration"
		role="dialog"
		aria-modal="true"
		aria-label={celebration.title}
		transition:fade={{ duration: 180 }}
	>
		<Celebration
			mascot={mascot.name}
			object={celebration.icon}
			title={celebration.title}
			text={celebration.kind === 'reward' ? mascot.lines.love : mascot.lines.cheer}
			note={
				celebration.kind === 'reward'
					? `${celebration.points} dépensés, reste ${balance}`
					: `+${celebration.points} dans la cagnotte`
			}
		>
			<Button block size="l" variant="spark" onclick={() => (celebration = null)}>
				{celebration.kind === 'reward' ? 'On en profite' : 'Quête réussie'}
			</Button>
		</Celebration>
	</div>
{/if}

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

	.celebration {
		position: fixed;
		z-index: 50;
		inset: 0;
		display: flex;
		overflow-y: auto;
	}
</style>
