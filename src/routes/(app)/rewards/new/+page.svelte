<script lang="ts">
	import RewardFields from '#lib/components/RewardFields.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Nouvelle récompense · HomeQuest</title>
</svelte:head>

<a href="/rewards" class="back-link">← Récompenses</a>
<h1 class="page-title mb-5">Nouvelle récompense</h1>

<SubmitForm error={form?.error} label="Créer la récompense">
	<RewardFields initial={{ title: '', description: '', iconEmoji: '🍕', costPoints: 100 }} />
</SubmitForm>
