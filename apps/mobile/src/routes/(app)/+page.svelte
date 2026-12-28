<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { formatDueLabel, formatTime } from '@homequest/domain';
	import { flip } from 'svelte/animate';
	import { fly, scale } from 'svelte/transition';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, isServerUp, send } from '#lib/api/client.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import type { MascotMood } from '#lib/brand/mascots/types.ts';
	import { findMascot } from '#lib/brand/roster.ts';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import DeviceReview from '#lib/components/DeviceReview.svelte';
	import { unlockName } from '#lib/components/unlock.ts';
	import { tapFeedback } from '#lib/native/haptics.ts';
	import Avatar from '#lib/ui/Avatar.svelte';
	import Bubble from '#lib/ui/Bubble.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Check from '#lib/ui/Check.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import LinkCard from '#lib/ui/LinkCard.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import Progress from '#lib/ui/Progress.svelte';
	import RewardCard from '#lib/ui/RewardCard.svelte';
	import TaskCard from '#lib/ui/TaskCard.svelte';
	import Toast from '#lib/ui/Toast.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type PlannedTask = PageProps['data']['dueToday'][number];
	type CompletedTask = { completionId: string; title: string; points: number };

	const TOAST_MS = 6000;
	const CHEER_MS = 2600;

	let last = $state<CompletedTask | null>(null);
	let cheering = $state(false);
	let pendingId = $state<string | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;
	let cheerTimer: ReturnType<typeof setTimeout> | undefined;

	const mascot = $derived(findMascot(data.mascot));
	const missing = $derived(data.household.hasPassphrase ? [] : data.members.filter((member) => !member.hasPasskey));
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

	function celebrate(completed: CompletedTask) {
		last = completed;
		cheering = true;
		clearTimeout(cheerTimer);
		clearTimeout(toastTimer);
		cheerTimer = setTimeout(() => (cheering = false), CHEER_MS);
		toastTimer = setTimeout(() => (last = null), TOAST_MS);
	}

	const complete = createAction(async (task: PlannedTask) => {
		pendingId = task.id;
		void tapFeedback();
		try {
			const { credited, ...completed } = await send(
				api.tasks[':id'].complete.$post({ param: { id: task.id }, json: { lastCompletionId: task.lastCompletionId } })
			);
			await refreshAll();
			if (credited) celebrate(completed);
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

	const failure = $derived(complete.error ?? undo.error);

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
	<TaskCard title={task.title} {detail} {late} object={task.icon} points={task.points} done={pending}>
		{#snippet control()}
			<Check
				checked={pending}
				disabled={pending}
				label="Marquer « {task.title} » comme faite"
				onchange={() => complete.run(task)}
			/>
		{/snippet}
	</TaskCard>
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
	<DeviceReview devices={data.devicesToReview} memberId={data.member.id} timezone={data.household.timezone} />

	{#if !data.isProtected}
		<LinkCard
			href="/members/access"
			object="key"
			title="Protège ton compte"
			detail="Entre avec {unlockName[data.platform]}"
		/>
	{/if}
	{#each missing as member (member.id)}
		<LinkCard href="/members/{member.id}" title="Invite {member.name}" detail="Envoie-lui son lien">
			{#snippet lead()}<Avatar name={member.mascot} size={50} />{/snippet}
		</LinkCard>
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
						detail="{completion.memberName ?? 'Ancien membre'}, {formatTime(
							new Date(completion.completedAt),
							data.household.timezone
						)}"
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
	{const completed = $derived(last)}
	<div class="toast" transition:fly={{ y: 30, duration: 260 }}>
		<Toast mascot={mascot.name} action="Annuler" onaction={() => undo.run(completed.completionId)}>
			{completed.title}, +{completed.points}
		</Toast>
	</div>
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
