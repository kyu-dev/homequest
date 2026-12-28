<script lang="ts">
	import { goto } from '$app/navigation';
	import { MAX_MEMBERS, type MascotName } from '@homequest/domain';
	import { createHousehold, enter, enterWithPassphrase } from '#lib/api/account.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import { findMascot } from '#lib/brand/roster.ts';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import { unlockHint, unlockName } from '#lib/components/unlock.ts';
	import Bubble from '#lib/ui/Bubble.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import MascotPicker from '#lib/ui/MascotPicker.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import type { PageProps } from './$types';

	type Step = 'hello' | 'create' | 'enter' | 'passphrase';

	let { data }: PageProps = $props();

	let step = $state<Step>('hello');
	let enterError = $state<string | null>(null);
	let others = $state([{ key: 0, name: '' }]);
	let myMascot = $derived<MascotName>(data.mascot);

	const mascot = $derived(findMascot(myMascot));

	const screens: Record<Exclude<Step, 'hello'>, { title: string; line: string }> = {
		create: { title: 'Notre foyer', line: 'Deux prénoms, un nom de maison, et c’est parti.' },
		enter: { title: 'Te revoilà', line: 'Montre-moi que c’est bien toi.' },
		passphrase: { title: 'Avec le mot de passe', line: 'Le nom du foyer et votre mot de passe, s’il te plaît.' }
	};

	function showEnterError(message: string) {
		enterError = message;
		step = 'enter';
	}

	async function openHousehold(form: FormData) {
		await createHousehold({
			name: String(form.get('householdName')),
			timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
			myName: String(form.get('myName')),
			mascot: myMascot,
			otherNames: others.map((other) => other.name)
		});
		await goto('/');
	}

	async function comeBack() {
		await enter();
		await goto('/');
	}

	async function comeBackWithPassphrase(form: FormData) {
		await enterWithPassphrase(String(form.get('householdName')), String(form.get('passphrase')));
		await goto('/welcome/profile');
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
				<Button block size="l" onclick={() => (step = 'create')}>Créer notre foyer</Button>
				<SubmitForm variant="secondary" label="J’ai déjà un compte" onsubmit={comeBack} onfail={showEnterError} />
			</div>
		</div>
	</main>
{:else}
	<main class="app-screen form" data-mascot={myMascot}>
		<header>
			<IconButton glyph="back" label="Retour" onclick={() => (step = step === 'passphrase' ? 'enter' : 'hello')} />
			<h1 class="page-title">{screens[step].title}</h1>
		</header>
		<div class="guide">
			<Mascot name={mascot.name} size={104} />
			<Bubble>{screens[step].line}</Bubble>
		</div>

		{#if step === 'create'}
			<SubmitForm label="Ouvrir la maison" onsubmit={openHousehold}>
				<Field label="Ton prénom" name="myName" maxlength={30} required autocomplete="given-name" />
				<section class="stack">
					<h2 class="field-title">Ta mascotte</h2>
					<MascotPicker label="Ta mascotte" bind:value={myMascot} />
				</section>

				<section class="stack">
					<h2 class="field-title">Avec qui ?</h2>
					{#each others as other, index (other.key)}
						<div class="other">
							<input
								name="memberName"
								bind:value={other.name}
								maxlength="30"
								placeholder="Son prénom"
								aria-label="Prénom {index + 2}"
								autocomplete="off"
							/>
							<IconButton tone="quiet" glyph="close" label="Retirer" onclick={() => others.splice(index, 1)} />
						</div>
					{/each}
					{#if others.length < MAX_MEMBERS - 1}
						<div>
							<Button
								size="s"
								variant="secondary"
								glyph="plus"
								onclick={() => others.push({ key: Date.now(), name: '' })}
							>
								Quelqu’un d’autre
							</Button>
						</div>
					{/if}
					<p class="soft-text">Tu leur enverras un lien juste après.</p>
				</section>

				<Field
					label="Nom du foyer"
					name="householdName"
					maxlength={40}
					required
					placeholder="La cabane"
					autocomplete="off"
				/>
				<p class="soft-text">{unlockHint[data.platform]}</p>
			</SubmitForm>
		{:else if step === 'enter'}
			{#if enterError}<Notice>{enterError}</Notice>{/if}
			<SubmitForm label="Entrer avec {unlockName[data.platform]}" onsubmit={comeBack} onfail={showEnterError} />
			<section class="stack">
				<h2 class="section-title mx-0!">Rien ne s’affiche ?</h2>
				<p class="soft-text">
					Demande un lien à quelqu’un de ton foyer : ça se passe dans Foyer, en touchant ton prénom. Ouvre-le sur ce
					téléphone et tu es de retour.
				</p>
			</section>
			<Button variant="ghost" block onclick={() => (step = 'passphrase')}>J’ai un mot de passe de foyer</Button>
		{:else}
			<SubmitForm label="Entrer" onsubmit={comeBackWithPassphrase}>
				<Field label="Nom du foyer" name="householdName" maxlength={40} required autocomplete="username" />
				<Field
					label="Mot de passe partagé"
					name="passphrase"
					type="password"
					maxlength={128}
					required
					autocomplete="current-password"
				/>
			</SubmitForm>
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

	.other {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.other > :global(.quiet) {
		margin: 0 -8px 0 0;
	}

	.other input {
		flex: 1;
		min-width: 0;
		min-height: 54px;
		padding: 0 18px;
		border: 2px solid var(--line);
		border-radius: var(--radius-m);
		background: var(--surface);
		font: 600 1.0625rem/1.2 var(--type-body);
	}

	.other input::placeholder {
		color: var(--ink-soft);
		opacity: 0.75;
	}

	.other input:focus {
		border-color: var(--hero-500);
		box-shadow: 0 0 0 4px var(--hero-soft);
		outline: none;
	}
</style>
