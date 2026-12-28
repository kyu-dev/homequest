<script lang="ts">
	import { goto } from '$app/navigation';
	import type { MascotName } from '@homequest/domain';
	import { homeAfterAuth, signIn, signUp } from '#lib/api/account.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import { findMascot } from '#lib/brand/roster.ts';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import Bubble from '#lib/ui/Bubble.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import type { PageProps } from './$types';

	type Step = 'hello' | 'signup' | 'login';

	let { data }: PageProps = $props();

	let step = $state<Step>('hello');
	let myMascot = $derived<MascotName>(data.mascot);

	const mascot = $derived(findMascot(myMascot));

	const screens: Record<Exclude<Step, 'hello'>, { title: string; line: string }> = {
		signup: { title: 'Créer un compte', line: 'Un prénom, un e-mail et un mot de passe, et c’est parti.' },
		login: { title: 'Te revoilà', line: 'Ton e-mail et ton mot de passe pour rentrer à la maison.' }
	};

	async function openAccount(form: FormData) {
		await signUp({
			name: String(form.get('name')),
			email: String(form.get('email')),
			password: String(form.get('password'))
		});
		await goto(await homeAfterAuth());
	}

	async function comeBack(form: FormData) {
		await signIn({ email: String(form.get('email')), password: String(form.get('password')) });
		await goto(await homeAfterAuth());
	}
</script>

<svelte:head>
	<title>Bienvenue · HomeQuest</title>
</svelte:head>

{#if step === 'hello'}
	<main class="hello">
		<div class="scene">
			<Wordmark height={34} />
			<Mascot name={mascot.name} size="min(286px, 38dvh)" label="{mascot.label}, la mascotte HomeQuest" />
		</div>
		<div class="pitch">
			<h1>La maison,<br />en équipe.</h1>
			<p>Partagez les tâches, remplissez la cagnotte à deux, puis faites-vous plaisir.</p>
			<div class="actions">
				<Button block size="l" onclick={() => (step = 'signup')}>Créer un compte</Button>
				<Button block size="l" variant="secondary" onclick={() => (step = 'login')}>J’ai déjà un compte</Button>
			</div>
		</div>
	</main>
{:else}
	<main class="app-screen form" data-mascot={myMascot}>
		<header>
			<IconButton glyph="back" label="Retour" onclick={() => (step = 'hello')} />
			<h1 class="page-title">{screens[step].title}</h1>
		</header>
		<div class="guide">
			<Mascot name={mascot.name} size={104} />
			<Bubble>{screens[step].line}</Bubble>
		</div>

		{#if step === 'signup'}
			<SubmitForm label="Créer mon compte" onsubmit={openAccount}>
				<Field label="Ton prénom" name="name" maxlength={30} required autocomplete="given-name" />
				<Field label="E-mail" name="email" type="email" required autocomplete="email" />
				<Field
					label="Mot de passe"
					name="password"
					type="password"
					minlength={8}
					maxlength={128}
					required
					autocomplete="new-password"
					hint="8 caractères minimum."
				/>
			</SubmitForm>
			<Button variant="ghost" block onclick={() => (step = 'login')}>J’ai déjà un compte</Button>
		{:else}
			<SubmitForm label="Entrer" onsubmit={comeBack}>
				<Field label="E-mail" name="email" type="email" required autocomplete="email" />
				<Field
					label="Mot de passe"
					name="password"
					type="password"
					maxlength={128}
					required
					autocomplete="current-password"
				/>
			</SubmitForm>
			<Button variant="ghost" block onclick={() => (step = 'signup')}>Créer un compte</Button>
		{/if}
	</main>
{/if}

<style>
	.hello {
		display: flex;
		flex-direction: column;
		min-height: 100dvh;
		text-align: center;
	}

	.scene {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: calc(env(safe-area-inset-top) + 28px) 22px 0;
		background: linear-gradient(var(--scene-from), var(--scene-to));
		color: var(--on-scene);
	}

	.scene > :global(.mascot) {
		margin-bottom: -14px;
	}

	.pitch {
		position: relative;
		display: grid;
		justify-items: center;
		width: 100%;
		max-width: 480px;
		margin: 0 auto;
		padding: 34px 22px calc(env(safe-area-inset-bottom) + 24px);
	}

	.pitch h1 {
		font: 900 2.5rem/0.98 var(--type-display);
		letter-spacing: -0.01em;
	}

	.pitch p {
		margin: 12px 0 28px;
		color: var(--ink-soft);
		font: 500 1.0625rem/1.4 var(--type-body);
		text-wrap: balance;
	}

	.actions {
		display: grid;
		gap: 8px;
		width: 100%;
	}

	.form {
		max-width: 480px;
		min-height: 100dvh;
		background: var(--canvas);
		color: var(--ink);
		margin: 0 auto;
		padding-bottom: calc(env(safe-area-inset-bottom) + 28px);
	}

	header {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.guide {
		display: grid;
		grid-template-columns: 104px minmax(0, 1fr);
		align-items: center;
		gap: 14px;
	}
</style>
