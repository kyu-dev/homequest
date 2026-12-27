<script lang="ts">
	import { enhance } from '$app/forms';
	import RewardFields from '#lib/components/RewardFields.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let confirmingDelete = $state(false);
</script>

<svelte:head>
	<title>{data.reward.title} · HomeQuest</title>
</svelte:head>

<a href="/rewards" class="mb-2 inline-block font-bold text-charcoal-soft">← Récompenses</a>
<h1 class="mb-4 text-2xl font-black">{data.reward.iconEmoji} {data.reward.title}</h1>

<SubmitForm action="?/update" error={form?.error} label="Enregistrer">
	{#key data.reward}
		<RewardFields initial={data.reward} />
	{/key}
</SubmitForm>

<div class="mt-8 border-t-2 border-cream-200 pt-6">
	{#if confirmingDelete}
		<form method="POST" action="?/delete" class="flex gap-2" {@attach enhance()}>
			<button class="btn btn-peach flex-1">Supprimer définitivement</button>
			<button type="button" class="btn btn-soft" onclick={() => (confirmingDelete = false)}>Annuler</button>
		</form>
	{:else}
		<button class="btn btn-danger w-full" onclick={() => (confirmingDelete = true)}>🗑️ Supprimer</button>
	{/if}
</div>
