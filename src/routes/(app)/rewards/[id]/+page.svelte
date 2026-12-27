<script lang="ts">
	import { enhance } from '$app/forms';
	import RewardFields from '#lib/components/RewardFields.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import Button from '#lib/ui/Button.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let confirming = $state(false);
</script>

<svelte:head>
	<title>{data.reward.title} · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title={data.reward.title} back="/rewards" />
	<SubmitForm action="?/update" error={form?.error} label="Enregistrer">
		<RewardFields initial={data.reward} />
	</SubmitForm>
	<Button variant="ghost" glyph="trash" block onclick={() => (confirming = true)}>Supprimer</Button>
</div>

<Sheet bind:open={confirming} mascot={data.mascot} title="Supprimer « {data.reward.title} » ?" text="Ses déblocages passés disparaîtront aussi du journal.">
	<form method="POST" action="?/delete" {@attach enhance()}>
		<Button type="submit" variant="danger" size="l" block>Supprimer pour de bon</Button>
	</form>
	<Button variant="ghost" block onclick={() => (confirming = false)}>Non, on la garde</Button>
</Sheet>
