<script lang="ts">
	import { goto } from '$app/navigation';
	import { enter, openProfile } from '#lib/api/account.ts';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { forgetToken } from '#lib/api/session.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import { findMascot } from '#lib/brand/roster.ts';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import { unlockName } from '#lib/components/unlock.ts';
	import Avatar from '#lib/ui/Avatar.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const mascot = $derived(findMascot(data.mascot));

	const select = createAction(async (memberId: string) => {
		await openProfile(memberId);
		await goto('/');
	});

	async function comeBack() {
		await enter();
		await goto('/');
	}

	async function leave() {
		await forgetToken();
		await goto('/welcome');
	}
</script>

<svelte:head>
	<title>Qui es-tu ? · HomeQuest</title>
</svelte:head>

<main>
	<div class="scene"><Mascot name={mascot.name} size={170} /></div>

	<div class="body">
		<header>
			<h1 class="page-title">Qui es-tu ?</h1>
			<p class="soft-text mt-1">Cet appareil sera lié à ton profil dans « {data.householdName} ».</p>
		</header>

		<div class="profiles">
			{#each data.members as member (member.id)}
				<button type="button" class="profile" disabled={select.pending} onclick={() => select.run(member.id)}>
					<Avatar name={member.mascot} size={88} />
					<span>{member.name}</span>
				</button>
			{/each}
		</div>

		{#if select.error}<Notice>{select.error}</Notice>{/if}

		<section class="stack">
			<h2 class="field-title">Ton prénom n’est pas là ?</h2>
			<p class="soft-text">Ton compte est protégé, il ne s’ouvre qu’avec ton propre accès.</p>
			<SubmitForm variant="secondary" label="Entrer avec {unlockName[data.platform]}" onsubmit={comeBack} />
		</section>

		<Button variant="ghost" block onclick={leave}>Changer de foyer</Button>
	</div>
</main>

<style>
	main {
		max-width: 480px;
		margin: 0 auto;
	}

	.scene {
		display: grid;
		justify-items: center;
		padding: calc(env(safe-area-inset-top) + 24px) 16px 6px;
		border-radius: 0 0 34px 34px;
		background: linear-gradient(var(--scene-from), var(--scene-to));
	}

	.body {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 22px;
		padding: 24px 16px calc(env(safe-area-inset-bottom) + 24px);
		text-align: center;
	}

	.profiles {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	.profile {
		display: grid;
		justify-items: center;
		gap: 14px;
		min-width: 0;
		margin-bottom: var(--edge);
		padding: 22px 12px 18px;
		border-radius: var(--radius-l);
		background: var(--surface);
		box-shadow:
			inset 0 0 0 2px var(--line),
			0 var(--edge) 0 var(--line-strong);
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 90ms ease-out,
			box-shadow 90ms ease-out;
	}

	.profile:active {
		transform: translateY(var(--edge));
		box-shadow: inset 0 0 0 2px var(--line-strong);
	}

	.profile:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 4px;
	}

	.profile span:last-child {
		max-width: 100%;
		overflow: hidden;
		font: 800 1.25rem/1.2 var(--type-display);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
