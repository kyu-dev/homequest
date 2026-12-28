<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { protectAccount } from '#lib/api/account.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import DeviceReview from '#lib/components/DeviceReview.svelte';
	import LinkSender from '#lib/components/LinkSender.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import { unlockHint, unlockName } from '#lib/components/unlock.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	async function protect() {
		await protectAccount();
		await refreshAll();
	}
</script>

<svelte:head>
	<title>Ton accès · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title="Ton accès" back="/members" />

	{#if data.isProtected}
		<DeviceReview devices={data.devicesToReview} memberId={data.member.id} timezone={data.household.timezone} />
		<Notice tone="good">Ton compte s’ouvre avec {unlockName[data.platform]}, et avec rien d’autre.</Notice>

		<section class="stack">
			<h2 class="section-title mx-0!">Un autre appareil ?</h2>
			<p class="soft-text">
				S’il partage ton compte iCloud ou Google, ton accès y est déjà : touche « J’ai déjà un compte ». Sinon, ouvre ce
				lien dessus.
			</p>
			<LinkSender
				memberId={data.member.id}
				label="Créer un lien pour moi"
				message="Mon accès HomeQuest"
				lifetime="Il marche une seule fois, pendant une heure. Ne l’envoie qu’à toi."
			/>
		</section>
	{:else}
		<div class="scene"><Mascot name={data.member.mascot} size={180} /></div>
		<section class="stack">
			<h2 class="page-title">Entre avec {unlockName[data.platform]}</h2>
			<p class="soft-text">
				Aujourd’hui, le mot de passe du foyer ouvre tous les comptes. Une fois ton accès activé, le tien ne s’ouvre plus
				que par toi. Tes autres appareils seront déconnectés.
			</p>
		</section>
		<SubmitForm label="Activer mon accès" onsubmit={protect}>
			<p class="soft-text">{unlockHint[data.platform]}</p>
		</SubmitForm>
	{/if}
</div>

<style>
	.scene {
		display: grid;
		justify-items: center;
		padding: 18px 0 2px;
		border-radius: var(--radius-l);
		background: linear-gradient(var(--scene-from), var(--scene-to));
	}
</style>
