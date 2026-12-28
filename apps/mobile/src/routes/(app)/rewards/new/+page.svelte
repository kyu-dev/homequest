<script lang="ts">
	import { goto } from '$app/navigation';
	import { api, send } from '#lib/api/client.ts';
	import { readRewardForm } from '#lib/components/reward-form.ts';
	import RewardFields from '#lib/components/RewardFields.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';

	async function create(form: FormData) {
		await send(api.rewards.$post({ json: readRewardForm(form) }));
		await goto('/rewards', { refreshAll: true });
	}
</script>

<svelte:head>
	<title>Nouvelle récompense · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title="Nouvelle récompense" back="/rewards" />
	<SubmitForm label="Ajouter la récompense" onsubmit={create}>
		<RewardFields initial={{ title: '', description: '', icon: 'pizza', costPoints: 100 }} />
	</SubmitForm>
</div>
