<script lang="ts">
	import { goto } from '$app/navigation';
	import { TASK_SUGGESTIONS, type Recurrence } from '@homequest/domain';
	import { api, send } from '#lib/api/client.ts';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import { readTaskForm } from '#lib/components/task-form.ts';
	import TaskForm from '#lib/components/TaskForm.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const initial = $derived({
		title: '',
		room: 'Cuisine',
		icon: 'broom',
		points: 10,
		recurrence: { type: 'every_n_days', interval: 1 } satisfies Recurrence,
		nextDueOn: data.today,
		shared: false
	});

	async function create(form: FormData) {
		await send(api.tasks.$post({ json: readTaskForm(form) }));
		await goto('/tasks', { refreshAll: true });
	}
</script>

<svelte:head>
	<title>Nouvelle tâche · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title="Nouvelle tâche" back="/tasks" />
	<SubmitForm label="Ajouter au foyer" onsubmit={create}>
		<TaskForm suggestions={TASK_SUGGESTIONS} dueLabel="Première fois" {initial} />
	</SubmitForm>
</div>
