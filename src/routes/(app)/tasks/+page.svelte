<script lang="ts">
	import { flip } from 'svelte/animate';
	import Mascot from '#lib/components/Mascot.svelte';
	import { formatDueLabel } from '#lib/dates.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let selectedRoom = $state<string | null>(null);

	const rooms = $derived([...new Set(data.tasks.map((task) => task.room))].sort());
	const visible = $derived(data.tasks.filter((task) => !selectedRoom || task.room === selectedRoom));
	const activeTasks = $derived(visible.filter((task) => task.active));
	const archivedTasks = $derived(visible.filter((task) => !task.active));
</script>

<svelte:head>
	<title>Tâches · HomeQuest</title>
</svelte:head>

{#snippet taskList(items: typeof visible)}
	<ul class="flex flex-col gap-2">
		{#each items as task (task.id)}
			<li animate:flip={{ duration: 250 }}>
				<a href="/tasks/{task.id}" class={['card flex items-center gap-3 p-3.5 transition-transform active:scale-[0.98]', !task.active && 'opacity-60 saturate-50']}>
					<span class="tile size-12 bg-sage-100/70 text-2xl">{task.iconEmoji}</span>
					<span class="min-w-0 flex-1">
						<span class="block truncate font-black">{task.title}</span>
						<span class="block truncate text-xs font-bold text-charcoal-soft">{task.room} · {task.recurrenceLabel}</span>
					</span>
					<span class="flex shrink-0 flex-col items-end gap-1 text-[11px] font-black">
						<span class="rounded-full bg-honey-100 px-2 py-0.5 text-honey-600">+{task.points} ✨</span>
						<span class="text-charcoal-soft">{task.active ? formatDueLabel(task.nextDueOn, data.today) : 'Archivée'}</span>
					</span>
					<span class="text-xl font-black text-charcoal-soft/40" aria-hidden="true">›</span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<div class="mb-4 flex items-center justify-between">
	<div>
		<h1 class="page-title">Tâches</h1>
		<p class="text-sm font-semibold text-charcoal-soft">{data.tasks.filter((task) => task.active).length} actives · récurrences sur mesure</p>
	</div>
	<a href="/tasks/new" class="btn btn-primary btn-sm">+ Nouvelle</a>
</div>

{#if rooms.length > 1}
	<div class="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
		<button class={['chip shrink-0', !selectedRoom && 'chip-active']} onclick={() => (selectedRoom = null)}>Toutes</button>
		{#each rooms as room (room)}
			<button class={['chip shrink-0', selectedRoom === room && 'chip-active']} onclick={() => (selectedRoom = room)}>{room}</button>
		{/each}
	</div>
{/if}

{#if data.tasks.length === 0}
	<div class="card flex flex-col items-center px-6 py-7 text-center">
		<Mascot mood="nudge" size={96} />
		<p class="mt-2 text-lg font-black">Aucune tâche pour l'instant</p>
		<p class="text-sm font-semibold text-charcoal-soft">Vaisselle, toilettes, chambre… à vous de jouer !</p>
		<a href="/tasks/new" class="btn btn-primary mt-4">Créer la première</a>
	</div>
{:else}
	{@render taskList(activeTasks)}
	{#if archivedTasks.length > 0}
		<h2 class="section-title mt-6">Archivées</h2>
		{@render taskList(archivedTasks)}
	{/if}
{/if}
