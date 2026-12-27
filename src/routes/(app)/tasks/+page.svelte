<script lang="ts">
	import { flip } from 'svelte/animate';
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
				<a href="/tasks/{task.id}" class={['card flex items-center gap-3 py-3 transition-transform active:translate-y-0.5', !task.active && 'opacity-60']}>
					<span class="grid size-11 shrink-0 place-items-center rounded-2xl bg-cream-100 text-2xl">{task.iconEmoji}</span>
					<span class="min-w-0 flex-1">
						<span class="block truncate font-extrabold">{task.title}</span>
						<span class="block truncate text-xs font-bold text-charcoal-soft">{task.room} · {task.recurrenceLabel}</span>
					</span>
					<span class="shrink-0 text-right text-xs font-extrabold">
						<span class="block text-honey-600">+{task.points} ✨</span>
						<span class="block text-charcoal-soft">{task.active ? formatDueLabel(task.nextDueOn, data.today) : 'Archivée'}</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<div class="mb-4 flex items-center justify-between">
	<h1 class="text-2xl font-black">Tâches</h1>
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
	<div class="card py-8 text-center">
		<p class="text-5xl">📝</p>
		<p class="mt-3 font-extrabold">Aucune tâche pour l'instant.</p>
		<p class="text-sm font-semibold text-charcoal-soft">Vaisselle, toilettes, chambre… à vous de jouer !</p>
		<a href="/tasks/new" class="btn btn-primary mt-4">Créer la première</a>
	</div>
{:else}
	{@render taskList(activeTasks)}
	{#if archivedTasks.length > 0}
		<h2 class="section-title mt-6">Archivées</h2>
		{@render taskList(archivedTasks)}
	{/if}
{/if}
