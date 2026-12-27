<script lang="ts">
	import { enhance } from '$app/forms';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import { findMascot } from '#lib/brand/roster.ts';
	import PasskeyForm from '#lib/components/PasskeyForm.svelte';
	import Avatar from '#lib/ui/Avatar.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import { unlockName } from '#lib/unlock.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const mascot = $derived(findMascot(data.mascot));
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

		<form method="POST" action="?/select" class="profiles" {@attach enhance()}>
			{#each data.members as member (member.id)}
				<button name="memberId" value={member.id} class="profile">
					<Avatar name={member.mascot} size={88} />
					<span>{member.name}</span>
				</button>
			{/each}
		</form>

		{#if form?.error}<Notice>{form.error}</Notice>{/if}

		<section class="stack">
			<h2 class="field-title">Ton prénom n’est pas là ?</h2>
			<p class="soft-text">Ton compte est protégé, il ne s’ouvre qu’avec ton propre accès.</p>
			<PasskeyForm action="/welcome?/enter" purpose="enter" variant="secondary" label="Entrer avec {unlockName[data.platform]}" />
		</section>

		<form method="POST" action="?/logout"><Button type="submit" variant="ghost" block>Changer de foyer</Button></form>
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
