<script lang="ts">
	import { goto } from '$app/navigation';
	import { inviteHeadline, type MascotName } from '@homequest/domain';
	import { acceptInvite, signIn, signUp } from '#lib/api/account.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import { findMascot } from '#lib/brand/roster.ts';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';
	import Field from '#lib/ui/Field.svelte';
	import MascotPicker from '#lib/ui/MascotPicker.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();

	const invite = $derived(data.invite);
	let mode = $state<'signup' | 'login' | 'join'>('signup');
	const current = $derived(data.signedIn ? 'join' : mode);
	let myMascot = $derived<MascotName>(data.invite?.memberMascot ?? data.mascot);

	const mascot = $derived(findMascot(myMascot));

	async function join(form: FormData) {
		const name = String(form.get('myName') ?? invite?.memberName ?? '');
		if (current === 'signup')
			await signUp({ name, email: String(form.get('email')), password: String(form.get('password')) });
		else if (current === 'login')
			await signIn({ email: String(form.get('email')), password: String(form.get('password')) });
		mode = 'join';
		await acceptInvite(params.token, { profile: { name, mascot: myMascot } });
		await goto('/', { replace: true });
	}
</script>

<svelte:head>
	<title>Invitation · HomeQuest</title>
	<meta name="robots" content="noindex" />
	<meta name="referrer" content="no-referrer" />
</svelte:head>

{#if !invite}
	<main class="alone">
		<EmptyState
			mascot={data.mascot}
			mood="nudge"
			title="Ce lien ne marche plus"
			text="Il a déjà servi ou il a expiré. Demandes-en un nouveau à ton foyer, ça prend dix secondes."
		>
			<Button href="/welcome">J’ai déjà mon accès</Button>
		</EmptyState>
	</main>
{:else if invite.connectedAs}
	<main class="alone">
		<EmptyState
			mascot={data.mascot}
			mood="nudge"
			title="Ce lien est pour {invite.memberName}"
			text="Sur cet appareil, c’est toi, {invite.connectedAs}. Envoie le lien à {invite.memberName} pour qu’il s’ouvre sur le bon téléphone."
		>
			<Button href="/">Retour à l’accueil</Button>
		</EmptyState>
	</main>
{:else if invite.isClaimed}
	<main class="alone">
		<EmptyState
			mascot={data.mascot}
			mood="nudge"
			title="Ce lien a déjà servi"
			text="{invite.memberName} a déjà rejoint le foyer. Connecte-toi avec ton e-mail et ton mot de passe."
		>
			<Button href="/welcome">Me connecter</Button>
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
				<h1 class="page-title">{inviteHeadline(invite)}</h1>
				<p class="soft-text mt-2">
					{current === 'join'
						? 'Dis-nous qui tu es et la maison est à toi aussi.'
						: 'Crée ton compte ou connecte-toi pour rejoindre la maison.'}
				</p>
			</header>

			<SubmitForm
				onsubmit={join}
				label={
					current === 'signup'
						? 'Créer mon compte et rejoindre'
						: current === 'login'
							? 'Me connecter et rejoindre'
							: 'Rejoindre le foyer'
				}
			>
				{#if current !== 'login'}
					<Field
						label="Ton prénom"
						name="myName"
						value={invite.memberName}
						maxlength={30}
						required
						autocomplete="given-name"
					/>
					<section class="stack">
						<h2 class="field-title">Ta mascotte</h2>
						<MascotPicker label="Ta mascotte" bind:value={myMascot} />
					</section>
				{/if}
				{#if current !== 'join'}
					<Field label="E-mail" name="email" type="email" required autocomplete="email" />
					<Field
						label="Mot de passe"
						name="password"
						type="password"
						minlength={current === 'signup' ? 8 : undefined}
						maxlength={128}
						required
						autocomplete={current === 'signup' ? 'new-password' : 'current-password'}
					/>
				{/if}
			</SubmitForm>

			{#if current === 'signup'}
				<Button variant="ghost" block onclick={() => (mode = 'login')}>J’ai déjà un compte</Button>
			{:else if current === 'login'}
				<Button variant="ghost" block onclick={() => (mode = 'signup')}>Créer un compte</Button>
			{/if}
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
