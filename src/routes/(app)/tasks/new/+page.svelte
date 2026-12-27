<script lang="ts">
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import TaskForm from '#lib/components/TaskForm.svelte';
	import { TASK_SUGGESTIONS } from '#lib/constants.ts';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const initial = $derived({
		title: '',
		room: 'Cuisine',
		icon: 'broom',
		points: 10,
		recurrenceType: 'every_n_days' as const,
		recurrenceInterval: 1,
		recurrenceDays: [],
		nextDueOn: data.today
	});
</script>

<svelte:head>
	<title>Nouvelle tâche · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title="Nouvelle tâche" back="/tasks" />
	<SubmitForm error={form?.error} label="Ajouter au foyer">
		<TaskForm suggestions={TASK_SUGGESTIONS} dueLabel="Première fois" {initial} />
	</SubmitForm>
</div>
