<script lang="ts">
	import { formatDueLabel, ROOM_ICONS } from '@homequest/domain';
	import { flip } from 'svelte/animate';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Chip from '#lib/ui/Chip.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import LinkCard from '#lib/ui/LinkCard.svelte';
	import Pill from '#lib/ui/Pill.svelte';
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
	{#each items as task (task.id)}
		<div animate:flip={{ duration: 250 }}>
			<LinkCard
				href="/tasks/{task.id}"
				title={task.title}
				detail={
					task.active
						? `${formatDueLabel(task.nextDueOn, data.today)}, ${task.recurrenceLabel.toLowerCase()}${task.shared ? ', à deux' : ''}`
						: task.recurrenceLabel
				}
				object={task.icon}
				muted={!task.active}
			>
				{#snippet trail()}<Pill size="s" tone="spark" object="spark">{task.points}</Pill>{/snippet}
			</LinkCard>
		</div>
	{/each}
{/snippet}

<div class="app-screen wide">
	<AppHeader {data} />

	<header class="flex items-center justify-between gap-3">
		<h1 class="page-title">Tâches</h1>
		{#if data.tasks.length > 0}<Button href="/tasks/new" size="s" glyph="plus">Tâche</Button>{/if}
	</header>

	{#if data.tasks.length === 0}
		<EmptyState
			mascot={data.mascot}
			mood="nudge"
			title="Aucune tâche pour l’instant"
			text="Vaisselle, poubelles, lessive… À vous de choisir ce qui compte."
		>
			<Button href="/tasks/new" glyph="plus">Créer la première</Button>
		</EmptyState>
	{:else}
		{#if rooms.length > 1}
			<div class="-mx-4 flex gap-2 overflow-x-auto px-4 *:shrink-0 md:flex-wrap" style:scrollbar-width="none">
				<Chip active={!selectedRoom} onclick={() => (selectedRoom = null)}>Toutes</Chip>
				{#each rooms as room (room)}
					<Chip object={ROOM_ICONS[room]} active={selectedRoom === room} onclick={() => (selectedRoom = room)}>
						{room}
					</Chip>
				{/each}
			</div>
		{/if}
		{#if activeTasks.length > 0}<section class="stack cards">{@render taskList(activeTasks)}</section>{/if}
		{#if archivedTasks.length > 0}
			<section class="stack cards">
				<h2 class="section-title">Archivées</h2>
				{@render taskList(archivedTasks)}
			</section>
		{/if}
	{/if}
</div>
