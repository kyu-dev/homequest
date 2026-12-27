<script lang="ts">
	import { enhance } from '$app/forms';
	import FormMessage from '#lib/components/FormMessage.svelte';
	import { AVATAR_EMOJIS } from '#lib/constants.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	let mode = $state<'create' | 'join' | null>(null);
	let submitting = $state(false);
	let newMembers = $state([
		{ key: 0, name: '', emoji: AVATAR_EMOJIS[0] },
		{ key: 1, name: '', emoji: AVATAR_EMOJIS[1] }
	]);
	let timezone = $state('UTC');

	$effect(() => {
		timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	});

	$effect(() => {
		if (form?.mode === 'join') mode = 'join';
	});

	function addMember() {
		const index = newMembers.length;
		newMembers.push({ key: Date.now(), name: '', emoji: AVATAR_EMOJIS[index % AVATAR_EMOJIS.length] });
	}

	function cycleEmoji(index: number) {
		const current = AVATAR_EMOJIS.indexOf(newMembers[index].emoji);
		newMembers[index].emoji = AVATAR_EMOJIS[(current + 1) % AVATAR_EMOJIS.length];
	}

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

<main class="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),2rem)] pb-[max(env(safe-area-inset-bottom),1.5rem)]">
	<header class="mb-8 text-center">
		<div class="mx-auto mb-4 grid size-24 animate-wiggle place-items-center rounded-[2rem] border-b-4 border-sage-700 bg-sage-500 text-5xl">
			🏡
		</div>
		<h1 class="text-4xl font-black text-sage-600">HomeQuest</h1>
		<p class="mt-2 font-semibold text-charcoal-soft">Les tâches de la maison, en équipe et en s'amusant ✨</p>
	</header>

	{#if mode === null}
		<div class="mt-auto flex flex-col gap-3">
			<button class="btn btn-primary text-lg" onclick={() => (mode = 'create')}>Créer un foyer</button>
			<button class="btn btn-soft text-lg" onclick={() => (mode = 'join')}>Rejoindre un foyer</button>
		</div>
	{:else if mode === 'create'}
		<form method="POST" action="?/create" class="flex flex-col gap-5" {@attach submit}>
			<input type="hidden" name="timezone" value={timezone} />
			<div>
				<label class="label" for="householdName">Nom du foyer</label>
				<input class="input" id="householdName" name="householdName" maxlength="40" required placeholder="La cabane" />
			</div>
			<div>
				<label class="label" for="passphrase">Mot de passe partagé</label>
				<input class="input" id="passphrase" name="passphrase" type="password" minlength="8" maxlength="128" required autocomplete="new-password" />
				<p class="mt-1 px-1 text-xs font-semibold text-charcoal-soft">Au moins 8 caractères. Partage-le avec ton/ta partenaire.</p>
			</div>

			<fieldset class="flex flex-col gap-2">
				<legend class="label">Membres du foyer</legend>
				{#each newMembers as member, index (member.key)}
					<div class="flex items-center gap-2">
						<button type="button" class="grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-b-4 border-cream-200 bg-white text-2xl" onclick={() => cycleEmoji(index)} aria-label="Changer d'avatar">
							{member.emoji}
						</button>
						<input type="hidden" name="memberEmoji" value={member.emoji} />
						<input class="input" name="memberName" bind:value={member.name} maxlength="30" placeholder="Prénom" required={index === 0} />
						{#if newMembers.length > 1}
							<button type="button" class="btn btn-soft btn-sm" onclick={() => newMembers.splice(index, 1)} aria-label="Retirer">✕</button>
						{/if}
					</div>
				{/each}
				{#if newMembers.length < 6}
					<button type="button" class="btn btn-soft btn-sm self-start" onclick={addMember}>+ Ajouter un membre</button>
				{/if}
			</fieldset>

			<FormMessage error={form?.error} />
			<button class="btn btn-primary text-lg" disabled={submitting}>{submitting ? 'Création…' : "C'est parti !"}</button>
			<button type="button" class="font-bold text-charcoal-soft" onclick={() => (mode = null)}>Retour</button>
		</form>
	{:else}
		<form method="POST" action="?/join" class="flex flex-col gap-5" {@attach submit}>
			<div>
				<label class="label" for="joinName">Nom du foyer</label>
				<input class="input" id="joinName" name="householdName" maxlength="40" required autocomplete="username" />
			</div>
			<div>
				<label class="label" for="joinPassphrase">Mot de passe partagé</label>
				<input class="input" id="joinPassphrase" name="passphrase" type="password" maxlength="128" required autocomplete="current-password" />
			</div>
			<FormMessage error={form?.error} />
			<button class="btn btn-primary text-lg" disabled={submitting}>{submitting ? 'Connexion…' : 'Rejoindre'}</button>
			<button type="button" class="font-bold text-charcoal-soft" onclick={() => (mode = null)}>Retour</button>
		</form>
	{/if}
</main>
