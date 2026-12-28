<script lang="ts">
	import { goto } from '$app/navigation';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, send } from '#lib/api/client.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import LinkSender from '#lib/components/LinkSender.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let sheetOpen = $state(false);

	const person = $derived(data.person);

	const remove = createAction(async () => {
		await send(api.household.members[':id'].$delete({ param: { id: person.id } }));
		await goto('/members', { refreshAll: true });
	});
</script>

<svelte:head>
	<title>{person.name} · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title={person.name} back="/members" />
	<div class="scene" data-mascot={person.mascot}><Mascot name={person.mascot} size={180} /></div>

	<section class="stack">
		{#if person.hasPasskey}
			<h2 class="section-title mx-0!">Un téléphone perdu ou changé ?</h2>
			<p class="soft-text">Envoie un nouveau lien à {person.name}. Ses appareils déjà reliés en seront prévenus.</p>
			<LinkSender
				memberId={person.id}
				label="Créer un nouveau lien"
				message="Ton nouvel accès HomeQuest"
				lifetime="Il marche une seule fois, pendant une heure."
			/>
		{:else}
			<h2 class="section-title mx-0!">Fais entrer {person.name}</h2>
			<p class="soft-text">Envoie ce lien par message. {person.name} l’ouvre, choisit sa mascotte, et c’est tout.</p>
			<LinkSender
				memberId={person.id}
				label="Inviter {person.name}"
				message="Rejoins-moi sur HomeQuest, notre maison t’attend"
				lifetime="Il marche une seule fois, pendant 7 jours."
			/>
		{/if}
	</section>

	<Button variant="ghost" block onclick={() => (sheetOpen = true)}>Retirer {person.name} du foyer</Button>
</div>

<Sheet
	bind:open={sheetOpen}
	mascot={data.mascot}
	title="Retirer {person.name} du foyer ?"
	text="Ses tâches faites restent dans le journal, sans son nom."
>
	{#if remove.error}<Notice>{remove.error}</Notice>{/if}
	<Button variant="danger" size="l" block loading={remove.pending} onclick={() => remove.run()}>
		Retirer du foyer
	</Button>
	<Button variant="ghost" block onclick={() => (sheetOpen = false)}>Annuler</Button>
</Sheet>

<style>
	.scene {
		display: grid;
		justify-items: center;
		padding: 18px 0 2px;
		border-radius: var(--radius-l);
		background: linear-gradient(var(--scene-from), var(--scene-to));
	}
</style>
