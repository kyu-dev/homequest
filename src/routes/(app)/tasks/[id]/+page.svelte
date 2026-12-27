<script lang="ts">
	import { enhance } from '$app/forms';
	import FormMessage from '#lib/components/FormMessage.svelte';
	import TaskForm from '#lib/components/TaskForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let confirmingDelete = $state(false);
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
	<title>{data.task.title} · HomeQuest</title>
</svelte:head>

<a href="/tasks" class="mb-2 inline-block font-bold text-charcoal-soft">← Tâches</a>
<h1 class="mb-4 text-2xl font-black">{data.task.iconEmoji} {data.task.title}</h1>

{#if form?.success}
	<p class="mb-4 rounded-2xl bg-sage-100 px-4 py-3 text-sm font-bold text-sage-700">{form.success}</p>
{/if}

<form method="POST" action="?/update" class="flex flex-col gap-5" {@attach submit}>
	{#key data.task}
		<TaskForm initial={data.task} dueLabel="Prochaine échéance" />
	{/key}
	<FormMessage error={form?.error} />
	<button class="btn btn-primary text-lg" disabled={submitting}>Enregistrer</button>
</form>

<div class="mt-8 flex flex-col gap-3 border-t-2 border-cream-200 pt-6">
	<form method="POST" action="?/toggleActive" {@attach enhance()}>
		<button class="btn btn-soft w-full">{data.task.active ? '📦 Archiver' : '♻️ Réactiver'}</button>
	</form>
	{#if confirmingDelete}
		<form method="POST" action="?/delete" class="flex gap-2" {@attach enhance()}>
			<button class="btn btn-peach flex-1">Supprimer définitivement</button>
			<button type="button" class="btn btn-soft" onclick={() => (confirmingDelete = false)}>Annuler</button>
		</form>
		<p class="px-1 text-xs font-semibold text-charcoal-soft">L'historique de cette tâche sera aussi supprimé. Archive-la pour le garder.</p>
	{:else}
		<button class="btn btn-danger w-full" onclick={() => (confirmingDelete = true)}>🗑️ Supprimer</button>
	{/if}
</div>
