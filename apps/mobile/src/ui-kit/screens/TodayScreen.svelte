<script lang="ts">
	import { fly } from 'svelte/transition';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import type { RosterEntry } from '#lib/brand/roster.ts';
	import type { MascotMood } from '#lib/brand/mascots/types.ts';
	import type { ObjectName } from '#lib/brand/icons/objects.ts';
	import MainNav from '#lib/ui/MainNav.svelte';
	import Bubble from '#lib/ui/Bubble.svelte';
	import Progress from '#lib/ui/Progress.svelte';
	import Check from '#lib/ui/Check.svelte';
	import TaskCard from '#lib/ui/TaskCard.svelte';
	import Toast from '#lib/ui/Toast.svelte';
	import TopBar from '#lib/ui/TopBar.svelte';
	import { members, navigation } from './sample.ts';

	let { mascot }: { mascot: RosterEntry } = $props();

	type Item = { title: string; detail: string; object: ObjectName; points: number; late?: string; done: boolean };

	let tasks = $state<Item[]>([
		{
			title: 'Nettoyer les toilettes',
			detail: 'Le samedi',
			object: 'toilet',
			points: 20,
			late: '1 jour de retard',
			done: false
		},
		{ title: 'Vaisselle', detail: 'Tous les jours', object: 'dishes', points: 10, done: false },
		{ title: 'Arroser les plantes', detail: 'Tous les 3 jours', object: 'plant', points: 5, done: false },
		{ title: 'Sortir les poubelles', detail: 'Lundi et jeudi', object: 'trash', points: 5, done: true }
	]);
	let last = $state<Item | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;

	const doneCount = $derived(tasks.filter((task) => task.done).length);
	const remaining = $derived(tasks.length - doneCount);
	const points = $derived(230 + tasks.reduce((sum, task) => sum + (task.done ? task.points : 0), 0));
	const mood: MascotMood = $derived(last ? 'cheer' : remaining === 0 ? 'sleep' : tasks[0]?.done ? 'happy' : 'nudge');

	function toggle(task: Item, done: boolean) {
		task.done = done;
		clearTimeout(timer);
		last = done ? task : null;
		timer = setTimeout(() => (last = null), 3200);
	}
</script>

<div class="top">
	<TopBar {members} streak={12} {points} />
	<div class="scene">
		<Mascot name={mascot.name} {mood} size={136} />
		<Bubble>{mascot.lines[mood]}</Bubble>
	</div>
	<div class="day">
		<Progress value={doneCount} max={tasks.length} size="l" label="Progression du jour" />
		<b>{doneCount}/{tasks.length}</b>
	</div>
</div>

<div class="list">
	<h2>{remaining === 0 ? 'Tout est fait' : `Encore ${remaining} aujourd’hui`}</h2>
	{#each tasks as task (task.title)}
		<TaskCard {...task}>
			{#snippet control()}
				<Check checked={task.done} label={task.title} onchange={(done) => toggle(task, done)} />
			{/snippet}
		</TaskCard>
	{/each}
</div>

{#if last}
	{const task = $derived(last)}
	<div class="toast" transition:fly={{ y: 30, duration: 260 }}>
		<Toast mascot={mascot.name} onundo={() => toggle(task, false)}>{task.title}, +{task.points}</Toast>
	</div>
{/if}

<MainNav items={navigation} current="today" />

<style>
	.top {
		display: grid;
		gap: 12px;
		padding: 50px 16px 18px;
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

	.list {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		flex: 1;
		align-content: start;
		gap: 10px;
		min-height: 0;
		padding: 18px 16px;
		overflow-y: auto;
		scrollbar-width: none;
	}

	h2 {
		margin: 0 4px 2px;
		font: 800 1.25rem/1.1 var(--type-display);
	}

	.toast {
		position: absolute;
		z-index: 4;
		right: 14px;
		bottom: 88px;
		left: 14px;
	}
</style>
