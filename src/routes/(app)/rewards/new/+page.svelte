<script lang="ts">
	import RewardFields from '#lib/components/RewardFields.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Nouvelle récompense · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title="Nouvelle récompense" back="/rewards" />
	<SubmitForm error={form?.error} label="Ajouter la récompense">
		<RewardFields initial={{ title: '', description: '', icon: 'pizza', costPoints: 100 }} />
	</SubmitForm>
</div>
