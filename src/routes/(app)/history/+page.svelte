<script lang="ts">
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

	const kindLabels = { task: 'Tâche faite', quest: 'Quête réussie', reward: 'Récompense débloquée' };
</script>

<svelte:head>
	<title>Historique · HomeQuest</title>
</svelte:head>

<h1 class="mb-4 text-2xl font-black">Historique</h1>

<section class="card mb-6 bg-sage-100/60">
	<h2 class="mb-3 font-black">Cette semaine, ensemble 💪</h2>
	<div class="mb-4 grid grid-cols-2 gap-3">
		<div class="rounded-2xl bg-white p-3 text-center">
			<p class="text-3xl font-black text-sage-600">{data.weekly.tasksDone}</p>
			<p class="text-xs font-bold text-charcoal-soft">tâches faites</p>
		</div>
		<div class="rounded-2xl bg-white p-3 text-center">
			<p class="text-3xl font-black text-honey-600">{data.weekly.pointsEarned}</p>
			<p class="text-xs font-bold text-charcoal-soft">points gagnés ✨</p>
		</div>
	</div>
	<ul class="flex flex-col gap-2">
		{#each recap as member (member.id)}
			<li class="flex items-center gap-2">
				<span class="w-7 text-center text-xl">{member.avatarEmoji}</span>
				<span class="w-20 truncate text-sm font-extrabold">{member.name}</span>
				<span class="h-3 flex-1 overflow-hidden rounded-full bg-white">
					<span class="block h-full rounded-full transition-[width] duration-700" style:width="{(member.tasksDone / maxTasks) * 100}%" style:background-color={member.color}></span>
				</span>
				<span class="w-16 text-right text-xs font-black text-charcoal-soft">{member.tasksDone} · {member.points}✨</span>
			</li>
		{/each}
	</ul>
</section>

{#if data.days.length === 0}
	<div class="card py-8 text-center">
		<p class="text-5xl">📜</p>
		<p class="mt-3 font-extrabold">L'aventure commence ici.</p>
		<p class="text-sm font-semibold text-charcoal-soft">Chaque tâche faite apparaîtra dans ce fil.</p>
	</div>
{:else}
	{#each data.days as group (group.day)}
		<section class="mb-5">
			<h2 class="section-title first-letter:uppercase">{formatDayLabel(group.day, data.today)}</h2>
			<ul class="flex flex-col gap-2">
				{#each group.events as event (event.kind + event.id)}
					<li class={['flex items-center gap-3 rounded-2xl px-3 py-2.5', event.kind === 'task' ? 'bg-white' : event.kind === 'quest' ? 'bg-sage-100' : 'bg-honey-100']}>
						<span class="text-2xl">{event.emoji}</span>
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
