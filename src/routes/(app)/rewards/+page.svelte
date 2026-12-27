<script lang="ts">
	import { enhance } from '$app/forms';
	import Celebration from '#lib/components/Celebration.svelte';
	import FormMessage from '#lib/components/FormMessage.svelte';
	import Mascot from '#lib/components/Mascot.svelte';
	import ProgressBar from '#lib/components/ProgressBar.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let tab = $state<'rewards' | 'quests'>('rewards');
	let celebration = $state<{ emoji: string; title: string; subtitle: string } | null>(null);
	let confirmingQuestId = $state<string | null>(null);

	const balance = $derived(data.household.pointsBalance);

	const celebrate = enhance(() => async ({ result, update }) => {
		if (result.type === 'success' && result.data?.celebration) {
			celebration = result.data.celebration as typeof celebration;
			navigator.vibrate?.([20, 40, 20]);
		}
		await update();
	});
</script>

<svelte:head>
	<title>Récompenses · HomeQuest</title>
</svelte:head>

<div class="mb-4 flex items-center justify-between">
	<div>
		<h1 class="page-title">Récompenses</h1>
		<p class="text-sm font-semibold text-charcoal-soft">Cagnotte : <span class="font-black text-honey-600">{balance} ✨</span></p>
	</div>
	<a href={tab === 'rewards' ? '/rewards/new' : '/rewards/quests/new'} class="btn btn-primary btn-sm">+ {tab === 'rewards' ? 'Récompense' : 'Quête'}</a>
</div>

<div class="mb-5 grid grid-cols-2 gap-1 rounded-2xl border border-cream-200/80 bg-cream-100/80 p-1" role="tablist">
	<button role="tab" aria-selected={tab === 'rewards'} class={['min-h-11 rounded-xl font-extrabold transition-all', tab === 'rewards' ? 'bg-white text-lavender-600 shadow-(--shadow-soft)' : 'text-charcoal-soft']} onclick={() => (tab = 'rewards')}>🎁 Récompenses</button>
	<button role="tab" aria-selected={tab === 'quests'} class={['min-h-11 rounded-xl font-extrabold transition-all', tab === 'quests' ? 'bg-white text-lavender-600 shadow-(--shadow-soft)' : 'text-charcoal-soft']} onclick={() => (tab = 'quests')}>🏆 Quêtes</button>
</div>

<div class="mb-4"><FormMessage error={form?.error} /></div>

{#if tab === 'rewards'}
	{#if data.rewards.length === 0}
		<div class="card flex flex-col items-center px-6 py-7 text-center">
			<Mascot mood="happy" size={96} />
			<p class="mt-2 text-lg font-black">Créez vos récompenses ensemble !</p>
			<p class="text-sm font-semibold text-charcoal-soft">Soirée pizza, massage, resto… à débloquer avec la cagnotte.</p>
			<a href="/rewards/new" class="btn btn-primary mt-4">Créer une récompense</a>
		</div>
	{:else}
		<ul class="flex flex-col gap-3">
			{#each data.rewards as reward (reward.id)}
				{const affordable = $derived(balance >= reward.costPoints)}
				<li class={['card', reward.pinned && 'border-honey-400/60 bg-linear-to-br from-honey-100/70 to-white']}>
					<div class="flex items-start gap-3">
						<span class="tile size-13 bg-honey-100 text-[1.75rem]">{reward.iconEmoji}</span>
						<a href="/rewards/{reward.id}" class="min-w-0 flex-1">
							<h3 class="truncate text-lg leading-tight font-black">{reward.title}</h3>
							{#if reward.description}<p class="line-clamp-2 text-sm font-semibold text-charcoal-soft">{reward.description}</p>{/if}
							<p class="mt-0.5 text-sm font-black text-honey-600">{reward.costPoints} ✨</p>
						</a>
						<form method="POST" action="?/togglePin" {@attach enhance()}>
							<input type="hidden" name="rewardId" value={reward.id} />
							<button class={['grid size-11 place-items-center rounded-full text-xl transition-all active:scale-90', reward.pinned ? 'bg-honey-400/30 shadow-[inset_0_-2px_0_rgb(201_143_28/0.25)]' : 'bg-cream-100 opacity-50 grayscale']} aria-label={reward.pinned ? 'Désépingler' : 'Épingler'} aria-pressed={reward.pinned}>📌</button>
						</form>
					</div>
					<div class="mt-3 flex items-center gap-3">
						<div class="flex-1"><ProgressBar value={Math.min(balance, reward.costPoints)} max={reward.costPoints} tone="honey" /></div>
						{#if affordable}
							<form method="POST" action="?/redeem" {@attach celebrate}>
								<input type="hidden" name="rewardId" value={reward.id} />
								<button class="btn btn-honey btn-sm">Débloquer</button>
							</form>
						{:else}
							<span class="shrink-0 rounded-full bg-cream-100 px-3 py-1.5 text-xs font-black text-charcoal-soft">Encore {reward.costPoints - balance} ✨</span>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
{:else}
	{#if data.activeQuests.length === 0}
		<div class="card flex flex-col items-center px-6 py-7 text-center">
			<Mascot mood="nudge" size={96} />
			<p class="mt-2 text-lg font-black">Aucune quête en cours</p>
			<p class="text-sm font-semibold text-charcoal-soft">Ex. : « 5 lessives cette semaine » pour un bonus de points.</p>
			<a href="/rewards/quests/new" class="btn btn-primary mt-4">Lancer une quête</a>
		</div>
	{:else}
		<ul class="flex flex-col gap-3">
			{#each data.activeQuests as quest (quest.id)}
				<li class="card">
					<div class="flex items-start gap-3">
						<span class="tile size-13 bg-lavender-100 text-[1.75rem]">{quest.iconEmoji}</span>
						<div class="min-w-0 flex-1">
							<h3 class="truncate text-lg leading-tight font-black">{quest.title}</h3>
							{#if quest.description}<p class="line-clamp-2 text-sm font-semibold text-charcoal-soft">{quest.description}</p>{/if}
							<p class="mt-0.5 text-sm font-black text-honey-600">Bonus +{quest.bonusPoints} ✨</p>
						</div>
						<button class="text-sm font-bold text-charcoal-soft" onclick={() => (confirmingQuestId = confirmingQuestId === quest.id ? null : quest.id)} aria-label="Options">•••</button>
					</div>
					<div class="mt-3 flex items-center gap-3">
						<div class="flex-1"><ProgressBar value={quest.currentCount} max={quest.targetCount} tone="lavender" /></div>
						<span class="text-sm font-black text-lavender-600">{quest.currentCount}/{quest.targetCount}</span>
						<form method="POST" action="?/advanceQuest" {@attach celebrate}>
							<input type="hidden" name="questId" value={quest.id} />
							<button class="btn btn-lavender btn-sm min-w-12 text-base">+1</button>
						</form>
					</div>
					{#if confirmingQuestId === quest.id}
						<form method="POST" action="?/deleteQuest" class="mt-3 flex gap-2" {@attach enhance()}>
							<input type="hidden" name="questId" value={quest.id} />
							<button class="btn btn-peach btn-sm flex-1">Supprimer la quête</button>
							<button type="button" class="btn btn-soft btn-sm" onclick={() => (confirmingQuestId = null)}>Annuler</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if data.completedQuests.length > 0}
		<h2 class="section-title mt-6">Quêtes réussies</h2>
		<ul class="flex flex-col gap-2">
			{#each data.completedQuests as quest (quest.id)}
				<li class="flex items-center gap-3 rounded-2xl border border-cream-200/70 bg-white/60 px-3 py-2.5">
					<span class="tile size-9 bg-lavender-50 text-lg">{quest.iconEmoji}</span>
					<span class="min-w-0 flex-1 truncate font-extrabold text-charcoal-soft">{quest.title}</span>
					<span class="text-sm font-black text-honey-600">+{quest.bonusPoints} ✨</span>
				</li>
			{/each}
		</ul>
	{/if}
{/if}

{#if celebration}
	<Celebration {...celebration} onclose={() => (celebration = null)} />
{/if}
