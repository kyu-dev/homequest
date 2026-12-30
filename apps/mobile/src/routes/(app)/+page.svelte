<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { formatDueLabel, formatTime, formatUntil, joinNames } from '@homequest/domain';
	import { flip } from 'svelte/animate';
	import { fly, scale } from 'svelte/transition';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, isServerUp, send } from '#lib/api/client.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import type { MascotMood } from '#lib/brand/mascots/types.ts';
	import { findMascot } from '#lib/brand/roster.ts';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import { tapFeedback } from '#lib/native/haptics.ts';
	import Avatar from '#lib/ui/Avatar.svelte';
	import BoostCard from '#lib/ui/BoostCard.svelte';
	import Bubble from '#lib/ui/Bubble.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Check from '#lib/ui/Check.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import LinkCard from '#lib/ui/LinkCard.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Progress from '#lib/ui/Progress.svelte';
	import RewardCard from '#lib/ui/RewardCard.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import SwipeRow from '#lib/ui/SwipeRow.svelte';
	import TaskCard from '#lib/ui/TaskCard.svelte';
	import Toast from '#lib/ui/Toast.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type PlannedTask = PageProps['data']['dueToday'][number];
	type Undoable = { text: string; undo: () => void };

	const TOAST_MS = 6000;
	const CHEER_MS = 2600;

	let last = $state<Undoable | null>(null);
	let menuTask = $state<PlannedTask | null>(null);
	let menuOpen = $state(false);
	let cheering = $state(false);
	let pendingId = $state<string | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;
	let cheerTimer: ReturnType<typeof setTimeout> | undefined;

	const mascot = $derived(findMascot(data.mascot));
	const missing = $derived(data.members.filter((member) => !member.hasAccount));
	const todo = $derived([...data.overdue, ...data.dueToday]);
	const doneCount = $derived(data.doneToday.length);
	const plannedCount = $derived(doneCount + todo.length);
	const nothingPlanned = $derived(plannedCount + data.soon.length === 0);
	const mood: MascotMood = $derived(
		cheering ? 'cheer' : data.overdue.length > 0 ? 'nudge' : plannedCount > 0 && todo.length === 0 ? 'sleep' : 'happy'
	);
	const headline = $derived(
		todo.length > 0
			? `Encore ${todo.length} aujourd’hui`
			: doneCount > 0
				? 'Tout est fait'
				: 'Rien de prévu aujourd’hui'
	);

	function showToast(toast: Undoable) {
		last = toast;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (last = null), TOAST_MS);
	}

	function celebrate(completionId: string, title: string, points: number) {
		cheering = true;
		clearTimeout(cheerTimer);
		cheerTimer = setTimeout(() => (cheering = false), CHEER_MS);
		showToast({ text: `${title}, +${points}`, undo: () => undo.run(completionId) });
	}

	const canSkip = (task: PlannedTask) => task.recurring && task.nextDueOn <= data.today;

	const complete = createAction(async (task: PlannedTask) => {
		pendingId = task.id;
		void tapFeedback();
		try {
			const { credited, completionId, title, points } = await send(
				api.tasks[':id'].complete.$post({
					param: { id: task.id },
					json: { lastCompletionId: task.lastCompletionId, seenDueOn: task.nextDueOn }
				})
			);
			await refreshAll();
			if (credited) celebrate(completionId, title, points);
		} finally {
			pendingId = null;
		}
	});

	const undo = createAction(async (completionId: string) => {
		pendingId = completionId;
		last = null;
		cheering = false;
		try {
			await send(api.tasks.completions[':id'].$delete({ param: { id: completionId } }));
			await refreshAll();
		} finally {
			pendingId = null;
		}
	});

	const skip = createAction(async (task: PlannedTask) => {
		menuOpen = false;
		pendingId = task.id;
		try {
			const { skipped, nextDueOn } = await send(
				api.tasks[':id'].skip.$post({
					param: { id: task.id },
					json: { lastCompletionId: task.lastCompletionId, seenDueOn: task.nextDueOn }
				})
			);
			await refreshAll();
			if (skipped)
				showToast({
					text: `« ${task.title} » sautée, ${formatDueLabel(nextDueOn, data.today).toLowerCase()}`,
					undo: () => unskip.run(task.id)
				});
		} finally {
			pendingId = null;
		}
	});

	const unskip = createAction(async (id: string) => {
		last = null;
		await send(api.tasks[':id'].skip.$delete({ param: { id } }));
		await refreshAll();
	});

	const toggleShared = createAction(async (task: PlannedTask) => {
		menuOpen = false;
		const shared = !task.shared;
		await send(api.tasks[':id'].shared.$put({ param: { id: task.id }, json: { shared } }));
		await refreshAll();
		showToast({
			text: shared ? `« ${task.title} » est maintenant à deux` : `« ${task.title} » n’est plus à deux`,
			undo: () => toggleShared.run({ ...task, shared })
		});
	});

	function openMenu(task: PlannedTask) {
		menuTask = task;
		menuOpen = true;
	}

	const failure = $derived(complete.error ?? undo.error ?? skip.error ?? unskip.error ?? toggleShared.error);

	async function refreshOnReturn() {
		if (document.visibilityState === 'visible' && (await isServerUp())) await refreshAll();
	}
</script>

<svelte:document onvisibilitychange={refreshOnReturn} />

<svelte:head>
	<title>Aujourd’hui · HomeQuest</title>
</svelte:head>

{#snippet taskItem(task: PlannedTask, detail: string, late?: string)}
	{const pending = $derived(pendingId === task.id)}
	<SwipeRow
		disabled={pending}
		leading={canSkip(task) ? { label: 'Sauter', glyph: 'moon', tone: 'calm' } : undefined}
		trailing={{ label: task.shared ? 'Plus à deux' : 'À deux', glyph: 'couple', tone: 'sunny' }}
		onleading={() => skip.run(task)}
		ontrailing={() => toggleShared.run(task)}
		onmenu={() => openMenu(task)}
	>
		<TaskCard
			title={task.title}
			detail={task.shared ? `${detail}, à deux` : detail}
			{late}
			object={task.icon}
			points={task.boostedPoints}
			boost={task.boostMultiplier}
			done={pending}
		>
			{#snippet control()}
				<div class="controls">
					<IconButton
						glyph="more"
						tone="quiet"
						label="Plus d’actions pour « {task.title} »"
						disabled={pending}
						onclick={() => openMenu(task)}
					/>
					<Check
						checked={pending}
						disabled={pending}
						label="Marquer « {task.title} » comme faite"
						onchange={() => complete.run(task)}
					/>
				</div>
			{/snippet}
		</TaskCard>
	</SwipeRow>
{/snippet}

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

<div class="lists">
	{#if failure}<Notice>{failure}</Notice>{/if}

	{#each missing as member (member.id)}
		<LinkCard href="/members/{member.id}" title="Invite {member.name}" detail="Envoie-lui son lien">
			{#snippet lead()}<Avatar name={member.mascot} size={50} />{/snippet}
		</LinkCard>
	{/each}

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
		/>
	{/each}

	{#if nothingPlanned}
		<EmptyState
			title="La liste est vide"
			text="Ajoutez une première tâche, elle reviendra ici chaque fois qu’il faut la faire."
		>
			<Button href="/tasks/new" glyph="plus">Créer une tâche</Button>
		</EmptyState>
	{:else}
		<section class="stack">
			<h1 class="section-title">{headline}</h1>
			{#each todo as task (task.id)}
				<div animate:flip={{ duration: 280 }} out:scale={{ duration: 180, start: 0.94 }}>
					{@render taskItem(
						task,
						task.recurrenceLabel,
						task.nextDueOn < data.today ? formatDueLabel(task.nextDueOn, data.today) : undefined
					)}
				</div>
			{/each}
		</section>
	{/if}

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
		<section class="stack">
			<h2 class="section-title">Fait aujourd’hui</h2>
			{#each data.doneToday as completion (completion.id)}
				<div animate:flip={{ duration: 280 }}>
					<TaskCard
						title={completion.title}
						detail="{completion.participantNames.length > 0
							? joinNames(completion.participantNames)
							: 'Ancien membre'}, {formatTime(
							new Date(completion.completedAt),
							data.household.timezone
						)}{completion.multiplier > 1 ? `, bonus ×${completion.multiplier}` : ''}"
						object={completion.icon}
						points={completion.pointsAwarded}
						done
					>
						{#snippet control()}
							<Check
								checked
								disabled={!completion.undoable || pendingId === completion.id}
								label="Annuler « {completion.title} »"
								onchange={() => undo.run(completion.id)}
							/>
						{/snippet}
					</TaskCard>
				</div>
			{/each}
		</section>
	{/if}

	{#if data.soon.length > 0}
		<section class="stack">
			<h2 class="section-title">Bientôt</h2>
			{#each data.soon as task (task.id)}
				<div animate:flip={{ duration: 280 }} out:scale={{ duration: 180, start: 0.94 }}>
					{@render taskItem(task, formatDueLabel(task.nextDueOn, data.today))}
				</div>
			{/each}
		</section>
	{/if}
</div>

{#if last}
	{const toast = $derived(last)}
	<div class="toast" transition:fly={{ y: 30, duration: 260 }}>
		<Toast mascot={mascot.name} action="Annuler" onaction={toast.undo}>{toast.text}</Toast>
	</div>
{/if}

{#if menuTask}
	{const task = $derived(menuTask)}
	<Sheet bind:open={menuOpen} mascot={data.mascot} title={task.title} text="Que veux-tu faire avec cette tâche ?">
		{#if canSkip(task)}
			<Button variant="secondary" size="l" block glyph="moon" onclick={() => skip.run(task)}>Sauter cette fois</Button>
		{/if}
		<Button variant="secondary" size="l" block glyph="couple" onclick={() => toggleShared.run(task)}>
			{task.shared ? 'Ne plus faire à deux' : 'Faire à deux'}
		</Button>
		<Button variant="ghost" block href="/tasks/{task.id}">Ouvrir la tâche</Button>
		<Button variant="ghost" block onclick={() => (menuOpen = false)}>Fermer</Button>
	</Sheet>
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
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 26px;
		padding: 22px 16px 28px;
	}

	.controls {
		display: flex;
		align-items: center;
		gap: 2px;
	}

	.toast {
		position: fixed;
		z-index: 40;
		right: 14px;
		bottom: calc(env(safe-area-inset-bottom) + 84px);
		left: 14px;
		max-width: 452px;
		margin: 0 auto;
	}
</style>
