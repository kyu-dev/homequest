<script lang="ts">
	import Mascot from '#lib/components/Mascot.svelte';
	import { formatDayLabel, formatTime } from '#lib/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const recap = $derived(
		data.members
			.map((member) => {
				const stats = data.weekly.byMember.find((row) => row.memberId === member.id);
				return { ...member, tasksDone: stats?.tasksDone ?? 0, points: stats?.points ?? 0 };
			})
			.sort((a, b) => b.tasksDone - a.tasksDone)
	);
	const maxTasks = $derived(Math.max(1, ...recap.map((member) => member.tasksDone)));

	const kindLabels = { task: 'Tâche', quest: 'Quête réussie', reward: 'Récompense' };
</script>

<svelte:head>
	<title>Historique · HomeQuest</title>
</svelte:head>

<h1 class="page-title mb-4">Historique</h1>

<section class="card mb-7 border-lavender-200/70 bg-linear-to-br from-lavender-100 via-white to-honey-100/60 p-5">
	<div class="mb-4 flex items-center gap-3">
		<Mascot mood={data.weekly.tasksDone > 0 ? 'cozy' : 'nudge'} size={64} />
		<div>
			<p class="text-xs font-black tracking-wide text-lavender-600 uppercase">Récap de la semaine</p>
			<h2 class="text-lg leading-tight font-black">{data.weekly.tasksDone > 0 ? 'Belle équipe, continuez ! 💪' : 'La semaine ne fait que commencer'}</h2>
		</div>
	</div>
	<div class="mb-4 grid grid-cols-2 gap-3">
		<div class="rounded-2xl bg-white/90 p-3 text-center shadow-(--shadow-soft)">
			<p class="text-3xl font-black text-sage-600">{data.weekly.tasksDone}</p>
			<p class="text-xs font-bold text-charcoal-soft">{data.weekly.tasksDone > 1 ? 'tâches faites' : 'tâche faite'}</p>
		</div>
		<div class="rounded-2xl bg-white/90 p-3 text-center shadow-(--shadow-soft)">
			<p class="text-3xl font-black text-honey-600">{data.weekly.pointsEarned}</p>
			<p class="text-xs font-bold text-charcoal-soft">{data.weekly.pointsEarned > 1 ? 'points gagnés' : 'point gagné'} ✨</p>
		</div>
	</div>
	<ul class="flex flex-col gap-2">
		{#each recap as member (member.id)}
			<li class="flex items-center gap-2">
				<span class="w-7 text-center text-xl">{member.avatarEmoji}</span>
				<span class="w-20 truncate text-sm font-extrabold">{member.name}</span>
				<span class="h-3 flex-1 overflow-hidden rounded-full bg-white shadow-[inset_0_1px_2px_rgb(45_49_46/0.08)]">
					<span class="block h-full rounded-full transition-[width] duration-700" style:width="{(member.tasksDone / maxTasks) * 100}%" style:background-color={member.color}></span>
				</span>
				<span class="w-16 text-right text-xs font-black text-charcoal-soft">{member.tasksDone} · {member.points}✨</span>
			</li>
		{/each}
	</ul>
</section>

{#if data.days.length === 0}
	<div class="card flex flex-col items-center px-6 py-7 text-center">
		<Mascot mood="happy" size={88} />
		<p class="mt-2 text-lg font-black">L'aventure commence ici</p>
		<p class="text-sm font-semibold text-charcoal-soft">Chaque tâche faite apparaîtra dans ce fil.</p>
	</div>
{:else}
	{#each data.days as group (group.day)}
		<section class="mb-5">
			<h2 class="section-title first-letter:uppercase">{formatDayLabel(group.day, data.today)}</h2>
			<ul class="flex flex-col gap-2">
				{#each group.events as event (event.kind + event.id)}
					<li class={['flex items-center gap-3 rounded-2xl border px-3 py-2.5', event.kind === 'task' ? 'border-cream-200/80 bg-white' : event.kind === 'quest' ? 'border-lavender-200 bg-lavender-50' : 'border-honey-400/30 bg-honey-100/70']}>
						<span class={['tile size-10 text-xl', event.kind === 'task' ? 'bg-sage-100/70' : 'bg-white']}>{event.emoji}</span>
						<div class="min-w-0 flex-1">
							<p class="truncate font-extrabold">{event.title}</p>
							<p class="truncate text-xs font-bold text-charcoal-soft">
								{kindLabels[event.kind]}
								{#if event.memberName}· {event.memberEmoji} {event.memberName}{/if}
								· {formatTime(event.at, data.household.timezone)}
							</p>
						</div>
						<span class={['shrink-0 text-sm font-black', event.points < 0 ? 'text-peach-600' : 'text-honey-600']}>
							{event.points > 0 ? '+' : ''}{event.points} ✨
						</span>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
{/if}
