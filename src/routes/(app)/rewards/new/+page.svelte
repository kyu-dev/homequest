<script lang="ts">
	import RewardFields from '#lib/components/RewardFields.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Nouvelle récompense · HomeQuest</title>
</svelte:head>

<a href="/rewards" class="mb-2 inline-block font-bold text-charcoal-soft">← Récompenses</a>
<h1 class="mb-4 text-2xl font-black">Nouvelle récompense</h1>

<SubmitForm error={form?.error} label="Créer la récompense">
	<RewardFields initial={{ title: '', description: '', iconEmoji: '🍕', costPoints: 100 }} />
</SubmitForm>
