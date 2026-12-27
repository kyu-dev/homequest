<script lang="ts">
	import { enhance } from '$app/forms';
	import { flip } from 'svelte/animate';
	import { fly, scale } from 'svelte/transition';
	import FormMessage from '#lib/components/FormMessage.svelte';
	import Mascot, { type MascotMood } from '#lib/components/Mascot.svelte';
	import ProgressBar from '#lib/components/ProgressBar.svelte';
	import TaskCard from '#lib/components/TaskCard.svelte';
	import { formatTime } from '#lib/dates.ts';
	import type { CompletedTask, TaskCardData } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let lastCompleted = $state<CompletedTask | null>(null);
	let pops = $state<{ id: number; x: number; y: number; points: number }[]>([]);
	let celebrating = $state(false);
	let toastTimer: ReturnType<typeof setTimeout> | undefined;
	let celebrateTimer: ReturnType<typeof setTimeout> | undefined;

	const doneCount = $derived(data.doneToday.length);
	const plannedCount = $derived(doneCount + data.overdue.length + data.dueToday.length);
	const remainingCount = $derived(data.overdue.length + data.dueToday.length);
	const allDone = $derived(plannedCount > 0 && remainingCount === 0);
	const mood: MascotMood = $derived(
		celebrating ? 'celebrate' : data.overdue.length > 0 ? 'nudge' : allDone ? 'cozy' : 'happy'
	);
	const headline = $derived.by(() => {
		if (celebrating) return 'Bien joué ! ✨';
		if (data.overdue.length > 0) return 'On rattrape ensemble ?';
		if (allDone) return 'Tout est fait, bravo !';
		if (plannedCount === 0) return 'Journée tranquille';
		return 'Mission du jour';
	});
	const subline = $derived.by(() => {
		if (data.overdue.length > 0) return `${data.overdue.length} tâche${data.overdue.length > 1 ? 's' : ''} en retard, on s'y met ?`;
		if (allDone) return 'La maison est toute douce, profitez !';
		if (remainingCount > 0) return `Encore ${remainingCount} tâche${remainingCount > 1 ? 's' : ''} pour aujourd'hui.`;
		return 'Rien de prévu, place au cocooning.';
	});

	function showUndoToast(completed: CompletedTask) {
		lastCompleted = completed;
		celebrating = true;
		clearTimeout(celebrateTimer);
		celebrateTimer = setTimeout(() => (celebrating = false), 2600);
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
		<section class="mb-7">
			<h2 class="section-title">
				<span class={['size-2 rounded-full', tone === 'overdue' ? 'bg-peach-500' : tone === 'soon' ? 'bg-lavender-400' : 'bg-sage-500']}></span>
				{title}
				<span class="rounded-full bg-cream-200/80 px-2 py-0.5 tracking-normal text-charcoal-soft">{tasks.length}</span>
			</h2>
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

<section class="card relative mb-5 overflow-hidden border-lavender-200/70 bg-linear-to-br from-lavender-100 via-white to-sage-100/70 p-5">
	<span class="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-honey-100/70 blur-2xl"></span>
	<div class="relative flex items-center gap-3">
		<Mascot {mood} size={92} class="-my-2 -ml-1" />
		<div class="min-w-0 flex-1">
			<p class="text-xs font-black tracking-wide text-lavender-600 uppercase">Coucou {data.member.name} !</p>
			<h1 class="text-[1.4rem] leading-tight font-black tracking-tight">{headline}</h1>
			<p class="mt-0.5 text-sm leading-snug font-semibold text-charcoal-soft">{subline}</p>
		</div>
	</div>
	{#if plannedCount > 0}
		<div class="relative mt-4 flex items-center gap-3">
			<div class="flex-1"><ProgressBar value={doneCount} max={plannedCount} label="Progression du jour" /></div>
			<span class="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-black text-sage-700 shadow-(--shadow-soft)">{doneCount}/{plannedCount}</span>
		</div>
	{/if}
</section>

{#if data.pinnedReward}
	{const reward = $derived(data.pinnedReward)}
	{const balance = $derived(data.household.pointsBalance)}
	{const unlocked = $derived(balance >= reward.costPoints)}
	{const percent = $derived(Math.min(100, Math.round((balance / reward.costPoints) * 100)))}
	<a href="/rewards" class={['card mb-7 block border-honey-400/50 bg-linear-to-br from-honey-100 to-white p-4 transition-transform active:scale-[0.99]', unlocked && 'ring-4 ring-honey-400/30']}>
		<div class="mb-3 flex items-center gap-3">
			<span class={['tile size-12 bg-white text-[1.75rem]', unlocked && 'animate-wiggle']}>{reward.iconEmoji}</span>
			<div class="min-w-0 flex-1">
				<p class="text-[11px] font-black tracking-wide text-honey-600 uppercase">📌 Objectif commun</p>
				<p class="truncate text-lg leading-tight font-black">{reward.title}</p>
			</div>
			<span class="shrink-0 text-2xl font-black text-honey-600">{percent}%</span>
		</div>
		<ProgressBar value={Math.min(balance, reward.costPoints)} max={reward.costPoints} tone="honey" size="lg" label="Progression vers {reward.title}" />
		<p class="mt-2 flex justify-between text-xs font-extrabold">
			{#if unlocked}
				<span class="text-sage-700">C'est débloquable, allez-y ! 🎉</span>
			{:else}
				<span class="text-charcoal-soft">Encore {reward.costPoints - balance} ✨</span>
			{/if}
			<span class="text-honey-600">{Math.min(balance, reward.costPoints)}/{reward.costPoints} ✨</span>
		</p>
	</a>
{/if}

<FormMessage error={form?.error} />

{@render group('En retard', data.overdue, 'overdue')}
{@render group("Aujourd'hui", data.dueToday, 'default')}
{@render group('Bientôt', data.soon, 'soon')}

{#if data.overdue.length + data.dueToday.length + data.soon.length === 0}
	<div class="card mb-7 flex flex-col items-center px-6 py-7 text-center">
		<Mascot mood="cozy" size={88} />
		<p class="mt-2 text-lg font-black">Rien de prévu pour l'instant</p>
		<p class="text-sm font-semibold text-charcoal-soft">Ajoutez vos premières tâches de la maison.</p>
		<a href="/tasks/new" class="btn btn-primary mt-4">Créer une tâche</a>
	</div>
{/if}

{#if data.doneToday.length > 0}
	<section class="mb-6">
		<h2 class="section-title"><span class="size-2 rounded-full bg-honey-400"></span>Déjà fait aujourd'hui</h2>
		<ul class="flex flex-col gap-2">
			{#each data.doneToday as completion (completion.id)}
				<li class="flex items-center gap-3 rounded-2xl border border-cream-200/70 bg-white/60 px-3 py-2.5" in:fly={{ y: -8 }}>
					<span class="tile size-9 bg-sage-100 text-lg">{completion.iconEmoji}</span>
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
		class="fixed inset-x-4 bottom-[calc(max(env(safe-area-inset-bottom),0.75rem)+5.5rem)] z-40 mx-auto flex max-w-sm items-center gap-3 rounded-2xl bg-charcoal px-4 py-3 text-white shadow-(--shadow-float)"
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
