<script lang="ts">
	import { goto, refreshAll } from '$app/navigation';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, send } from '#lib/api/client.ts';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import { readTaskUpdate } from '#lib/components/task-form.ts';
	import TaskForm from '#lib/components/TaskForm.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let confirming = $state(false);
	let notice = $state<string | null>(null);

	const param = $derived({ id: data.task.id });

	async function update(form: FormData) {
		await send(api.tasks[':id'].$put({ param, json: readTaskUpdate(form) }));
		await goto('/tasks', { refreshAll: true });
	}

	const toggleActive = createAction(async () => {
		notice = null;
		const { active } = await send(api.tasks[':id'].active.$put({ param, json: { active: !data.task.active } }));
		await refreshAll();
		notice = active ? 'Tâche réactivée !' : 'Tâche archivée.';
	});

	const remove = createAction(async () => {
		await send(api.tasks[':id'].$delete({ param }));
		await goto('/tasks', { refreshAll: true });
	});
</script>

<svelte:head>
	<title>{data.task.title} · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title={data.task.title} back="/tasks" />
	{#if notice}<Notice tone="good">{notice}</Notice>{/if}

	<SubmitForm label="Enregistrer" onsubmit={update}>
		<TaskForm initial={data.task} dueLabel="Prochaine fois" />
	</SubmitForm>

	<div class="stack">
		{#if toggleActive.error}<Notice>{toggleActive.error}</Notice>{/if}
		<Button variant="secondary" block loading={toggleActive.pending} onclick={() => toggleActive.run()}>
			{data.task.active ? 'Archiver' : 'Réactiver'}
		</Button>
		<Button variant="ghost" glyph="trash" block onclick={() => (confirming = true)}>Supprimer</Button>
	</div>
</div>

<Sheet
	bind:open={confirming}
	mascot={data.mascot}
	title="Supprimer « {data.task.title} » ?"
	text="Une tâche déjà faite ne peut pas être supprimée : archive-la pour garder son historique."
>
	{#if remove.error}<Notice>{remove.error}</Notice>{/if}
	<Button variant="danger" size="l" block loading={remove.pending} onclick={() => remove.run()}>
		Supprimer pour de bon
	</Button>
	<Button variant="ghost" block onclick={() => (confirming = false)}>Non, on la garde</Button>
</Sheet>
