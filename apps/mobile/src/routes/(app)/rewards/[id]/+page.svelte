<script lang="ts">
	import { goto } from '$app/navigation';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, send } from '#lib/api/client.ts';
	import { readRewardForm } from '#lib/components/reward-form.ts';
	import RewardFields from '#lib/components/RewardFields.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let confirming = $state(false);

	const param = $derived({ id: data.reward.id });

	async function update(form: FormData) {
		await send(api.rewards[':id'].$put({ param, json: readRewardForm(form) }));
		await goto('/rewards', { refreshAll: true });
	}

	const remove = createAction(async () => {
		await send(api.rewards[':id'].$delete({ param }));
		await goto('/rewards', { refreshAll: true });
	});
</script>

<svelte:head>
	<title>{data.reward.title} · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title={data.reward.title} back="/rewards" />
	<SubmitForm label="Enregistrer" onsubmit={update}>
		<RewardFields initial={data.reward} />
	</SubmitForm>
	<Button variant="ghost" glyph="trash" block onclick={() => (confirming = true)}>Supprimer</Button>
</div>

<Sheet
	bind:open={confirming}
	mascot={data.mascot}
	title="Supprimer « {data.reward.title} » ?"
	text="Elle ne pourra plus être débloquée. Ses déblocages passés restent dans le journal."
>
	{#if remove.error}<Notice>{remove.error}</Notice>{/if}
	<Button variant="danger" size="l" block loading={remove.pending} onclick={() => remove.run()}>Supprimer</Button>
	<Button variant="ghost" block onclick={() => (confirming = false)}>Non, on la garde</Button>
</Sheet>
