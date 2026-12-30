<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { formatDueLabel } from '@homequest/domain';
	import { flip } from 'svelte/animate';
	import { scale } from 'svelte/transition';
	import { isServerUp } from '#lib/api/client.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import { findMascot } from '#lib/brand/roster.ts';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import { createCelebration } from '#lib/components/celebration.svelte.ts';
	import CelebrationOverlay from '#lib/components/CelebrationOverlay.svelte';
	import { createCheer } from '#lib/components/cheer.svelte.ts';
	import CompletedTaskRow from '#lib/components/CompletedTaskRow.svelte';
	import PlannedTaskRow from '#lib/components/PlannedTaskRow.svelte';
	import SurpriseQuest from '#lib/components/SurpriseQuest.svelte';
	import TaskActionsSheet from '#lib/components/TaskActionsSheet.svelte';
	import { createTaskGestures } from '#lib/components/task-gestures.svelte.ts';
	import { mascotMood, todayHeadline, type PlannedTask } from '#lib/components/today.ts';
	import { createUndoToast } from '#lib/components/undo-toast.svelte.ts';
	import UndoToast from '#lib/components/UndoToast.svelte';
	import Avatar from '#lib/ui/Avatar.svelte';
	import Bubble from '#lib/ui/Bubble.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import LinkCard from '#lib/ui/LinkCard.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Progress from '#lib/ui/Progress.svelte';
	import RewardCard from '#lib/ui/RewardCard.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const toast = createUndoToast();
	const cheer = createCheer();
	const celebration = createCelebration();
	const gestures = createTaskGestures({ today: () => data.today, toast, cheer, celebration });

	let menuTask = $state<PlannedTask | null>(null);
	let menuOpen = $state(false);

	const mascot = $derived(findMascot(data.mascot));
	const missing = $derived(data.members.filter((member) => !member.hasAccount));
	const todo = $derived([...data.overdue, ...data.dueToday]);
	const doneCount = $derived(data.doneToday.length);
	const plannedCount = $derived(doneCount + todo.length);
	const nothingPlanned = $derived(plannedCount + data.soon.length === 0);
	const mood = $derived(
		mascotMood({ cheering: cheer.active, overdueCount: data.overdue.length, todoCount: todo.length, doneCount })
	);
	const headline = $derived(todayHeadline({ todoCount: todo.length, doneCount }));

	function openMenu(task: PlannedTask) {
		menuTask = task;
		menuOpen = true;
	}

	async function refreshWhenVisible() {
		if (document.visibilityState === 'visible' && (await isServerUp())) await refreshAll();
	}
</script>

<svelte:document onvisibilitychange={refreshWhenVisible} />

<svelte:head>
	<title>Aujourd’hui · HomeQuest</title>
</svelte:head>

<div class="top">
	<AppHeader {data} />
	<div class="scene">
		<Mascot name={mascot.name} {mood} size={136} />
		<Bubble>{mascot.lines[mood]}</Bubble>
	</div>
	{#if plannedCount > 0}
		<div class="day">
			<Progress value={doneCount} max={plannedCount} size="l" label="Progression du jour" />
			<b>{doneCount}/{plannedCount}</b>
		</div>
	{/if}
</div>

<div class="lists columns">
	<div class="column">
		{#if gestures.failure}<Notice>{gestures.failure}</Notice>{/if}

		{#each missing as member (member.id)}
			<LinkCard href="/members/{member.id}" title="Invite {member.name}" detail="Envoie-lui son lien">
				{#snippet lead()}<Avatar name={member.mascot} size={50} />{/snippet}
			</LinkCard>
		{/each}

		{#if data.quest}
			<SurpriseQuest quest={data.quest} timezone={data.household.timezone} onend={refreshWhenVisible} />
		{/if}

		{#if nothingPlanned}
			<EmptyState
				title="La liste est vide"
				text="Ajoutez une première tâche, elle reviendra ici chaque fois qu’il faut la faire."
			>
				<Button href="/tasks/new" glyph="plus">Créer une tâche</Button>
			</EmptyState>
		{:else}
			<section class="stack cards">
				<h1 class="section-title">{headline}</h1>
				{#each todo as task (task.id)}
					<div animate:flip={{ duration: 280 }} out:scale={{ duration: 180, start: 0.94 }}>
						<PlannedTaskRow
							{task}
							detail={task.recurrenceLabel}
							today={data.today}
							pending={gestures.pendingId === task.id}
							oncomplete={gestures.complete.run}
							onskip={gestures.skip.run}
							ontoggleshared={gestures.toggleShared.run}
							onmenu={openMenu}
						/>
					</div>
				{/each}
			</section>
		{/if}
	</div>
	<div class="column">
		{#if data.pinnedReward}
			{const reward = $derived(data.pinnedReward)}
			<RewardCard
				title={reward.title}
				object={reward.icon}
				cost={reward.costPoints}
				balance={data.household.pointsBalance}
				href="/rewards"
				pinned
			>
				{#snippet action()}<Button variant="spark" size="s" block href="/rewards">C’est dans la poche</Button>{/snippet}
			</RewardCard>
		{/if}

		{#if data.doneToday.length > 0}
			<section class="stack cards">
				<h2 class="section-title">Fait aujourd’hui</h2>
				{#each data.doneToday as completion (completion.id)}
					<div animate:flip={{ duration: 280 }}>
						<CompletedTaskRow
							{completion}
							timezone={data.household.timezone}
							pending={gestures.pendingId === completion.id}
							onundo={gestures.undo.run}
						/>
					</div>
				{/each}
			</section>
		{/if}

		{#if data.soon.length > 0}
			<section class="stack cards">
				<h2 class="section-title">Bientôt</h2>
				{#each data.soon as task (task.id)}
					<div animate:flip={{ duration: 280 }} out:scale={{ duration: 180, start: 0.94 }}>
						<PlannedTaskRow
							{task}
							detail={formatDueLabel(task.nextDueOn, data.today)}
							today={data.today}
							pending={gestures.pendingId === task.id}
							oncomplete={gestures.complete.run}
							onskip={gestures.skip.run}
							ontoggleshared={gestures.toggleShared.run}
							onmenu={openMenu}
						/>
					</div>
				{/each}
			</section>
		{/if}
	</div>
</div>

<UndoToast toast={toast.current} mascot={mascot.name} />
<CelebrationOverlay
	win={celebration.win}
	{mascot}
	balance={data.household.pointsBalance}
	onclose={celebration.dismiss}
/>

{#if menuTask}
	{const task = $derived(menuTask)}
	<TaskActionsSheet
		{task}
		today={data.today}
		mascot={data.mascot}
		bind:open={menuOpen}
		onskip={gestures.skip.run}
		ontoggleshared={gestures.toggleShared.run}
	/>
{/if}

<style>
	.top {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 12px;
		padding: calc(env(safe-area-inset-top) + 14px) 16px 18px;
		border-radius: 0 0 34px 34px;
		background: linear-gradient(var(--scene-from), var(--scene-to));
	}

	.scene {
		display: grid;
		grid-template-columns: 136px minmax(0, 1fr);
		align-items: center;
		gap: 14px;
	}

	.day {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 9px 14px 9px 10px;
		border-radius: var(--radius-full);
		background: var(--surface);
		color: var(--ink);
		font: 800 1.0625rem/1 var(--type-display);
	}

	.lists {
		gap: 26px;
		padding: 22px 16px 28px;
	}

	@media (min-width: 768px) {
		.top {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: center;
			gap: 12px 20px;
			margin: calc(env(safe-area-inset-top) + 24px) 16px 0;
			padding: 16px 20px 18px;
			border-radius: 34px;
		}

		.top > :global(.bar) {
			grid-column: 1 / -1;
		}
	}
</style>
