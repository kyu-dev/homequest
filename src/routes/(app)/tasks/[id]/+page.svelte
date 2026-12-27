<script lang="ts">
	import { enhance } from '$app/forms';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import TaskForm from '#lib/components/TaskForm.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let confirming = $state(false);
</script>

<svelte:head>
	<title>{data.task.title} · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title={data.task.title} back="/tasks" />
	{#if form && 'success' in form}<Notice tone="good">{form.success}</Notice>{/if}

	<SubmitForm action="?/update" error={form && 'error' in form ? form.error : null} label="Enregistrer">
		<TaskForm initial={data.task} dueLabel="Prochaine fois" />
	</SubmitForm>

	<div class="stack">
		<form method="POST" action="?/toggleActive" {@attach enhance()}>
			<Button type="submit" variant="secondary" block>{data.task.active ? 'Archiver' : 'Réactiver'}</Button>
		</form>
		<Button variant="ghost" glyph="trash" block onclick={() => (confirming = true)}>Supprimer</Button>
	</div>
</div>

<Sheet bind:open={confirming} mascot={data.mascot} title="Supprimer « {data.task.title} » ?" text="Son historique partira avec elle. Archive-la si tu veux le garder.">
	<form method="POST" action="?/delete" {@attach enhance()}>
		<Button type="submit" variant="danger" size="l" block>Supprimer pour de bon</Button>
	</form>
	<Button variant="ghost" block onclick={() => (confirming = false)}>Non, on la garde</Button>
</Sheet>
