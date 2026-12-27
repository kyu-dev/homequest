<script lang="ts">
	import { enhance } from '$app/forms';
	import { flip } from 'svelte/animate';
	import { fly, scale } from 'svelte/transition';
	import FormMessage from '#lib/components/FormMessage.svelte';
	import ProgressBar from '#lib/components/ProgressBar.svelte';
	import TaskCard from '#lib/components/TaskCard.svelte';
	import { formatTime } from '#lib/dates.ts';
	import type { CompletedTask, TaskCardData } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let lastCompleted = $state<CompletedTask | null>(null);
	let pops = $state<{ id: number; x: number; y: number; points: number }[]>([]);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;

	const doneCount = $derived(data.doneToday.length);
	const plannedCount = $derived(doneCount + data.overdue.length + data.dueToday.length);
	const allDone = $derived(plannedCount > 0 && data.overdue.length + data.dueToday.length === 0);

	function showUndoToast(completed: CompletedTask) {
		lastCompleted = completed;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (lastCompleted = null), 6000);
	}

	function spawnPop(origin: DOMRect, points: number) {
		const id = Date.now() + Math.random();
		pops.push({ id, x: origin.left + origin.width / 2, y: origin.top, points });
		setTimeout(() => (pops = pops.filter((pop) => pop.id !== id)), 900);
	}

	const undo = enhance(() => async ({ update }) => {
		lastCompleted = null;
		await update();
	});
</script>

<svelte:head>
	<title>Aujourd'hui · HomeQuest</title>
</svelte:head>

{#snippet group(title: string, tasks: TaskCardData[], tone: 'overdue' | 'default' | 'soon')}
	{#if tasks.length > 0}
		<section class="mb-6">
			<h2 class="section-title">{title} <span class="text-charcoal-soft/60">· {tasks.length}</span></h2>
			<ul class="flex flex-col gap-3">
				{#each tasks as task (task.id)}
					<li animate:flip={{ duration: 300 }} out:scale={{ duration: 200, start: 0.9 }}>
						<TaskCard {task} today={data.today} {tone} onCompleted={showUndoToast} onPop={spawnPop} />
					</li>
				{/each}
			</ul>
		</section>
	{/if}
{/snippet}

<section class="card mb-6 bg-sage-100/60">
	<div class="mb-3 flex items-end justify-between gap-2">
		<div>
			<p class="text-sm font-bold text-sage-700">Coucou {data.member.name} {data.member.avatarEmoji}</p>
			<h1 class="text-2xl leading-tight font-black">
				{#if allDone}Tout est fait, bravo ! 🎉{:else if plannedCount === 0}Journée tranquille 🌿{:else}Mission du jour{/if}
			</h1>
		</div>
		<p class="shrink-0 text-sm font-extrabold text-sage-700">{doneCount}/{plannedCount}</p>
	</div>
	<ProgressBar value={doneCount} max={plannedCount} />
</section>

{#if data.pinnedReward}
	{const reward = $derived(data.pinnedReward)}
	{const balance = $derived(data.household.pointsBalance)}
	<a href="/rewards" class="card mb-6 flex items-center gap-3 border-honey-400/60 bg-honey-100/50">
		<span class="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-3xl">{reward.iconEmoji}</span>
		<div class="min-w-0 flex-1">
			<div class="mb-1.5 flex items-baseline justify-between gap-2">
				<p class="truncate font-extrabold">📌 {reward.title}</p>
				<p class="shrink-0 text-xs font-black text-honey-600">{Math.min(balance, reward.costPoints)}/{reward.costPoints} ✨</p>
			</div>
			<ProgressBar value={Math.min(balance, reward.costPoints)} max={reward.costPoints} tone="honey" />
			{#if balance >= reward.costPoints}
				<p class="mt-1.5 text-xs font-black text-sage-700">C'est débloquable, allez-y ! 🎉</p>
			{/if}
		</div>
	</a>
{/if}

<FormMessage error={form?.error} />

{@render group('En retard', data.overdue, 'overdue')}
{@render group("Aujourd'hui", data.dueToday, 'default')}
{@render group('Bientôt', data.soon, 'soon')}

{#if data.overdue.length + data.dueToday.length + data.soon.length === 0}
	<div class="card mb-6 py-8 text-center">
		<p class="text-5xl">🛋️</p>
		<p class="mt-3 font-extrabold">Rien de prévu pour l'instant.</p>
		<a href="/tasks/new" class="btn btn-primary mt-4">Créer une tâche</a>
	</div>
{/if}

{#if data.doneToday.length > 0}
	<section class="mb-6">
		<h2 class="section-title">Déjà fait aujourd'hui</h2>
		<ul class="flex flex-col gap-2">
			{#each data.doneToday as completion (completion.id)}
				<li class="flex items-center gap-3 rounded-2xl bg-cream-100 px-3 py-2" in:fly={{ y: -8 }}>
					<span class="text-xl">{completion.iconEmoji}</span>
					<div class="min-w-0 flex-1">
						<p class="truncate text-sm font-extrabold text-charcoal-soft line-through decoration-sage-500 decoration-2">{completion.title}</p>
						<p class="text-xs font-bold text-charcoal-soft">
							{completion.memberEmoji ?? '👤'} {completion.memberName ?? 'Ancien membre'} · {formatTime(completion.completedAt, data.household.timezone)} · +{completion.pointsAwarded} ✨
						</p>
					</div>
					{#if completion.undoable}
						<form method="POST" action="?/undo" {@attach undo}>
							<input type="hidden" name="completionId" value={completion.id} />
							<button class="btn btn-soft btn-sm">Annuler</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if lastCompleted}
	<div
		class="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-40 mx-auto flex max-w-sm items-center gap-3 rounded-2xl border-b-4 border-black/30 bg-charcoal px-4 py-3 text-white"
		transition:fly={{ y: 24, duration: 250 }}
		role="status"
	>
		<p class="min-w-0 flex-1 truncate text-sm font-bold">« {lastCompleted.title} » faite · +{lastCompleted.points} ✨</p>
		<form method="POST" action="?/undo" {@attach undo}>
			<input type="hidden" name="completionId" value={lastCompleted.completionId} />
			<button class="text-sm font-black text-honey-400">Annuler</button>
		</form>
	</div>
{/if}

{#each pops as pop (pop.id)}
	<span
		class="pointer-events-none fixed z-50 animate-pop text-2xl font-black whitespace-nowrap text-honey-600 drop-shadow-sm"
		style:left="{pop.x}px"
		style:top="{pop.y}px"
		aria-hidden="true"
	>
		+{pop.points} ✨
	</span>
{/each}
