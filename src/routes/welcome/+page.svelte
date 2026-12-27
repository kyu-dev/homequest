<script lang="ts">
	import { enhance } from '$app/forms';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import type { MascotName } from '#lib/brand/mascots/types.ts';
	import { findMascot } from '#lib/brand/roster.ts';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { MAX_MEMBERS } from '#lib/constants.ts';
	import Bubble from '#lib/ui/Bubble.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import MascotPicker from '#lib/ui/MascotPicker.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let mode = $state<'create' | 'join' | null>(null);
	let submitting = $state(false);
	let others = $state([{ key: 0, name: '' }]);
	let myMascot = $derived<MascotName>(data.mascot);
	let timezone = $state('UTC');

	const mascot = $derived(findMascot(myMascot));

	$effect(() => {
		timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	});

	$effect(() => {
		if (form?.mode === 'join') mode = 'join';
	});

	const submit = enhance(() => {
		submitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			submitting = false;
		};
	});
</script>

<svelte:head>
	<title>Bienvenue · HomeQuest</title>
</svelte:head>

{#if mode === null}
	<main class="hello">
		<div class="scene">
			<Wordmark height={34} />
			<Mascot name={mascot.name} size="min(286px, 38dvh)" label="{mascot.label}, la mascotte HomeQuest" />
		</div>
		<div class="pitch">
			<h1>La maison,<br />en équipe.</h1>
			<p>Partagez les tâches, remplissez la cagnotte à deux, puis faites-vous plaisir.</p>
			<div class="actions">
				<Button block size="l" onclick={() => (mode = 'create')}>Créer notre foyer</Button>
				<Button block size="l" variant="secondary" onclick={() => (mode = 'join')}>J’ai déjà un foyer</Button>
			</div>
		</div>
	</main>
{:else}
	<main class="app-screen form" data-mascot={myMascot}>
		<header>
			<IconButton glyph="back" label="Retour" onclick={() => (mode = null)} />
			<h1 class="page-title">{mode === 'create' ? 'Notre foyer' : 'Te revoilà'}</h1>
		</header>
		<div class="guide">
			<Mascot name={mascot.name} size={104} />
			<Bubble>{mode === 'create' ? 'Un nom, un mot de passe pour deux, et c’est parti.' : 'Le nom du foyer et votre mot de passe, s’il te plaît.'}</Bubble>
		</div>

		{#if mode === 'create'}
			<form method="POST" action="?/create" {@attach submit}>
				<input type="hidden" name="timezone" value={timezone} />
				<Field label="Ton prénom" name="myName" maxlength={30} required autocomplete="given-name" />
				<section class="stack">
					<h2 class="field-title">Ta mascotte</h2>
					<MascotPicker label="Ta mascotte" bind:value={myMascot} />
				</section>

				<section class="stack">
					<h2 class="field-title">Avec qui ?</h2>
					{#each others as other, index (other.key)}
						<div class="other">
							<input name="memberName" bind:value={other.name} maxlength="30" placeholder="Son prénom" aria-label="Prénom {index + 2}" autocomplete="off" />
							<IconButton tone="quiet" glyph="close" label="Retirer" onclick={() => others.splice(index, 1)} />
						</div>
					{/each}
					{#if others.length < MAX_MEMBERS - 1}
						<div><Button size="s" variant="secondary" glyph="plus" onclick={() => others.push({ key: Date.now(), name: '' })}>Quelqu’un d’autre</Button></div>
					{/if}
					<p class="soft-text">Chacun choisira sa mascotte sur son propre appareil.</p>
				</section>

				<Field label="Nom du foyer" name="householdName" maxlength={40} required placeholder="La cabane" autocomplete="off" />
				<Field label="Mot de passe partagé" name="passphrase" type="password" minlength={8} maxlength={128} required autocomplete="new-password" hint="8 caractères au moins. Il sert à rejoindre le foyer." />

				{#if form?.error}<Notice>{form.error}</Notice>{/if}
				<Button type="submit" size="l" block loading={submitting}>Ouvrir la maison</Button>
			</form>
		{:else}
			<form method="POST" action="?/join" {@attach submit}>
				<Field label="Nom du foyer" name="householdName" maxlength={40} required autocomplete="username" />
				<Field label="Mot de passe partagé" name="passphrase" type="password" maxlength={128} required autocomplete="current-password" />
				{#if form?.error}<Notice>{form.error}</Notice>{/if}
				<Button type="submit" size="l" block loading={submitting}>Rejoindre</Button>
			</form>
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
		color: var(--ink);
		max-width: 480px;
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

	form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 22px;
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
