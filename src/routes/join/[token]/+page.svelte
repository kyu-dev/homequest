<script lang="ts">
	import { page } from '$app/state';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import type { MascotName } from '#lib/brand/mascots/types.ts';
	import { findMascot } from '#lib/brand/roster.ts';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import PasskeyForm from '#lib/components/PasskeyForm.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Field from '#lib/ui/Field.svelte';
	import MascotPicker from '#lib/ui/MascotPicker.svelte';
	import { unlockHint, unlockName } from '#lib/unlock.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const invite = $derived(data.invite);
	let myMascot = $derived<MascotName>(data.invite?.memberMascot ?? data.mascot);

	const mascot = $derived(findMascot(myMascot));
	const headline = $derived(
		!invite ? '' : invite.isNewDevice ? `Te revoilà, ${invite.memberName}` : invite.creatorName ? `${invite.creatorName} t’attend dans « ${invite.householdName} »` : `Bienvenue dans « ${invite.householdName} »`
	);
</script>

<svelte:head>
	<title>Invitation · HomeQuest</title>
	<meta name="robots" content="noindex" />
	<meta name="referrer" content="no-referrer" />
	{#if invite}
		<meta property="og:title" content={headline} />
		<meta property="og:description" content="Partagez les tâches de la maison, remplissez la cagnotte à deux, puis faites-vous plaisir." />
		<meta property="og:image" content="{page.url.origin}/icons/{invite.memberMascot}-any-512.png" />
	{/if}
</svelte:head>

{#if !invite}
	<main class="alone">
		<EmptyState mascot={data.mascot} mood="nudge" title="Ce lien ne marche plus" text="Il a déjà servi ou il a expiré. Demandes-en un nouveau à ton foyer, ça prend dix secondes.">
			<Button href="/">J’ai déjà mon accès</Button>
		</EmptyState>
	</main>
{:else if invite.connectedAs}
	<main class="alone">
		<EmptyState mascot={data.mascot} mood="nudge" title="Ce lien est pour {invite.memberName}" text="Sur cet appareil, c’est toi, {invite.connectedAs}. Envoie le lien à {invite.memberName} pour qu’il s’ouvre sur le bon téléphone.">
			<Button href="/">Retour à l’accueil</Button>
		</EmptyState>
	</main>
{:else}
	<main data-mascot={myMascot}>
		<div class="scene">
			<Wordmark height={26} />
			<Mascot name={mascot.name} mood="cheer" size={176} />
		</div>
		<div class="body">
			<header>
				<h1 class="page-title">{headline}</h1>
				<p class="soft-text mt-2">{invite.isNewDevice ? 'Relie cet appareil à ton compte, tout est resté en place.' : 'Dis-nous qui tu es et la maison est à toi aussi.'}</p>
			</header>

			<PasskeyForm purpose="join" label={invite.isNewDevice ? `Entrer avec ${unlockName[data.platform]}` : `Rejoindre avec ${unlockName[data.platform]}`}>
				<input type="hidden" name="token" value={invite.token} />
				{#if !invite.isNewDevice}
					<Field label="Ton prénom" name="myName" value={invite.memberName} maxlength={30} required autocomplete="given-name" />
					<section class="stack">
						<h2 class="field-title">Ta mascotte</h2>
						<MascotPicker label="Ta mascotte" bind:value={myMascot} />
					</section>
				{/if}
				<p class="soft-text">{unlockHint[data.platform]}</p>
			</PasskeyForm>
		</div>
	</main>
{/if}

<style>
	main {
		max-width: 480px;
		min-height: 100dvh;
		margin: 0 auto;
		background: var(--canvas);
		color: var(--ink);
	}

	.alone {
		display: grid;
		align-items: center;
		padding: 16px;
	}

	.scene {
		display: grid;
		justify-items: center;
		gap: 14px;
		padding: calc(env(safe-area-inset-top) + 24px) 16px 4px;
		border-radius: 0 0 34px 34px;
		background: linear-gradient(var(--scene-from), var(--scene-to));
		color: var(--on-scene);
	}

	.body {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 24px;
		padding: 24px 16px calc(env(safe-area-inset-bottom) + 24px);
	}
</style>
