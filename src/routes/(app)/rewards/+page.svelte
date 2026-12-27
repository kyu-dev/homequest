<script lang="ts">
	import { enhance } from '$app/forms';
	import { fade } from 'svelte/transition';
	import { findMascot } from '#lib/brand/roster.ts';
	import AppHeader from '#lib/components/AppHeader.svelte';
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

	let { data, form }: PageProps = $props();

	type CelebrationData = { kind: 'reward' | 'quest'; icon: string; title: string; points: number };

	let celebration = $state<CelebrationData | null>(null);
	let removing = $state<{ id: string; title: string } | null>(null);
	let sheetOpen = $state(false);
	let pendingId = $state<string | null>(null);

	const mascot = $derived(findMascot(data.mascot));
	const balance = $derived(data.household.pointsBalance);

	const celebrate = enhance(({ formData }) => {
		pendingId = String(formData.get('rewardId') ?? formData.get('questId'));
		return async ({ result, update }) => {
			await update();
			pendingId = null;
			if (result.type === 'success' && result.data?.celebration) {
				celebration = result.data.celebration as CelebrationData;
				navigator.vibrate?.([20, 40, 20]);
			}
		};
	});

	const removeQuest = enhance(() => async ({ update }) => {
		sheetOpen = false;
		await update();
	});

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

	{#if form && 'error' in form}<Notice>{form.error}</Notice>{/if}

	<section class="stack">
		<header class="flex items-center justify-between gap-3">
			<h2 class="section-title">Récompenses</h2>
			{#if data.rewards.length > 0}<Button href="/rewards/new" size="s" variant="secondary" glyph="plus">Récompense</Button>{/if}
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
					<form method="POST" action="?/togglePin" {@attach enhance()}>
						<input type="hidden" name="rewardId" value={reward.id} />
						<IconButton type="submit" tone="quiet" glyph="pin" pressed={reward.pinned} label="Épingler « {reward.title} » comme objectif" />
					</form>
				{/snippet}
				{#snippet action()}
					<form method="POST" action="?/redeem" {@attach celebrate}>
						<input type="hidden" name="rewardId" value={reward.id} />
						<Button type="submit" variant="spark" size="s" block loading={pendingId === reward.id}>Débloquer pour {reward.costPoints}</Button>
					</form>
				{/snippet}
			</RewardCard>
		{:else}
			<EmptyState mascot={mascot.name} title="Vous économisez pour quoi ?" text="Soirée pizza, grasse mat’, week-end… Vos points servent à ça.">
				<Button href="/rewards/new" glyph="plus">Créer une récompense</Button>
			</EmptyState>
		{/each}
	</section>

	<section class="stack">
		<header class="flex items-center justify-between gap-3">
			<h2 class="section-title">Quêtes</h2>
			<Button href="/rewards/quests/new" size="s" variant="secondary" glyph="plus">Quête</Button>
		</header>
		{#each data.activeQuests as quest (quest.id)}
			<QuestCard title={quest.title} detail={quest.description} object={quest.icon} current={quest.currentCount} target={quest.targetCount} bonus={quest.bonusPoints}>
				{#snippet corner()}<IconButton tone="quiet" glyph="trash" label="Abandonner « {quest.title} »" onclick={() => askRemoval(quest)} />{/snippet}
				{#snippet action()}
					<form method="POST" action="?/advanceQuest" {@attach celebrate}>
						<input type="hidden" name="questId" value={quest.id} />
						<Button type="submit" size="s" glyph="plus" loading={pendingId === quest.id}>1</Button>
					</form>
				{/snippet}
			</QuestCard>
		{:else}
			<p class="soft-text mx-1">Un défi à relever à deux, comme « 5 lessives cette semaine », avec un bonus de points à la clé.</p>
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

<Sheet bind:open={sheetOpen} mascot={mascot.name} title="Abandonner « {removing?.title} » ?" text="L’avancement de la quête sera perdu, vos points restent.">
	<form method="POST" action="?/deleteQuest" {@attach removeQuest}>
		<input type="hidden" name="questId" value={removing?.id} />
		<Button type="submit" variant="danger" size="l" block>Abandonner la quête</Button>
	</form>
	<Button variant="ghost" block onclick={() => (sheetOpen = false)}>Non, on continue</Button>
</Sheet>

{#if celebration}
	<div class="celebration" role="dialog" aria-modal="true" aria-label={celebration.title} transition:fade={{ duration: 180 }}>
		<Celebration
			mascot={mascot.name}
			object={celebration.icon}
			title={celebration.title}
			text={celebration.kind === 'reward' ? mascot.lines.love : mascot.lines.cheer}
			note={celebration.kind === 'reward' ? `${celebration.points} dépensés, reste ${balance}` : `+${celebration.points} dans la cagnotte`}
		>
			<Button block size="l" variant="spark" onclick={() => (celebration = null)}>{celebration.kind === 'reward' ? 'On en profite' : 'Quête réussie'}</Button>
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
