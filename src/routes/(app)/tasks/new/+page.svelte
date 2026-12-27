<script lang="ts">
	import { enhance } from '$app/forms';
	import FormMessage from '#lib/components/FormMessage.svelte';
	import TaskForm from '#lib/components/TaskForm.svelte';
	import { TASK_SUGGESTIONS } from '#lib/constants.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);

	const submit = enhance(() => {
		submitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			submitting = false;
		};
	});
</script>

<svelte:head>
	<title>Nouvelle tâche · HomeQuest</title>
</svelte:head>

<a href="/tasks" class="mb-2 inline-block font-bold text-charcoal-soft">← Tâches</a>
<h1 class="mb-4 text-2xl font-black">Nouvelle tâche</h1>

<form method="POST" class="flex flex-col gap-5" {@attach submit}>
	<TaskForm
		suggestions={TASK_SUGGESTIONS}
		dueLabel="Première fois"
		initial={{
			title: '',
			room: 'Cuisine',
			iconEmoji: '🧹',
			points: 10,
			recurrenceType: 'every_n_days',
			recurrenceInterval: 1,
			recurrenceDays: [],
			nextDueOn: data.today
		}}
	/>
	<FormMessage error={form?.error} />
	<button class="btn btn-primary text-lg" disabled={submitting}>Créer la tâche</button>
</form>
