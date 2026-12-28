<script lang="ts">
	import { goto } from '$app/navigation';
	import { inviteTokenFrom, MAX_MEMBERS, type MascotName } from '@homequest/domain';
	import { createHousehold } from '#lib/api/account.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import { findMascot } from '#lib/brand/roster.ts';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import Bubble from '#lib/ui/Bubble.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Field from '#lib/ui/Field.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import MascotPicker from '#lib/ui/MascotPicker.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let step = $state<'create' | 'join'>('create');
	let myMascot = $derived<MascotName>(data.mascot);
	let others = $state([{ key: 0, name: '' }]);
	let code = $state('');
	let codeError = $state<string | null>(null);

	const mascot = $derived(findMascot(myMascot));

	async function openHousehold(form: FormData) {
		await createHousehold({
			name: String(form.get('householdName')),
			timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
			mascot: myMascot,
			otherNames: others.map((other) => other.name)
		});
		await goto('/');
	}

	function joinWithCode() {
		const token = inviteTokenFrom(code);
		if (!token) {
			codeError = 'Ce code ne ressemble pas à une invitation. Colle le lien ou le code reçu.';
			return;
		}
		void goto(`/join/${token}`);
	}
</script>

<svelte:head>
	<title>Notre foyer · HomeQuest</title>
</svelte:head>

<main class="app-screen form" data-mascot={myMascot}>
	<header>
		<IconButton glyph="back" label="Retour" onclick={() => (step = 'create')} />
		<h1 class="page-title">{step === 'create' ? 'Notre foyer' : 'Rejoindre un foyer'}</h1>
	</header>
	<div class="guide">
		<Mascot name={mascot.name} size={104} />
		<Bubble>
			{step === 'create'
				? 'Un nom de maison, ta mascotte, et c’est parti.'
				: 'Colle le code ou le lien que ton foyer t’a envoyé.'}
		</Bubble>
	</div>

	{#if step === 'create'}
		<SubmitForm label="Ouvrir la maison" onsubmit={openHousehold}>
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
		</SubmitForm>
		<Button variant="ghost" block onclick={() => (step = 'join')}>J’ai un code d’invitation</Button>
	{:else}
		{#if codeError}<Notice>{codeError}</Notice>{/if}
		<Field label="Code ou lien d’invitation" bind:value={code} autocomplete="off" />
		<Button block size="l" onclick={joinWithCode}>Rejoindre le foyer</Button>
		<Button variant="ghost" block onclick={() => (step = 'create')}>Créer notre foyer</Button>
	{/if}
</main>

<style>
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
