<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import type { MascotName } from '@homequest/domain';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, send } from '#lib/api/client.ts';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import { findMascot, roster } from '#lib/brand/roster.ts';
	import IconChoice from '#lib/components/IconChoice.svelte';
	import { isNative } from '#lib/native/platform.ts';
	import Bubble from '#lib/ui/Bubble.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const mascot = $derived(findMascot(data.mascot));
	let changed = $state(false);
	const mood = $derived(changed ? 'cheer' : 'happy');

	const choose = createAction(async (choice: MascotName) => {
		await send(api.household.me.mascot.$put({ json: { mascot: choice } }));
		await refreshAll();
		changed = true;
	});
</script>

<svelte:head>
	<title>Ta mascotte · HomeQuest</title>
</svelte:head>

<div class="scene">
	<IconButton glyph="back" label="Retour" href="/members" />
	<div class="stage">
		<Bubble tail="bottom">{mascot.lines[mood]}</Bubble>
		<Mascot name={mascot.name} {mood} size={210} />
	</div>
</div>

<div class="body">
	{#if choose.error}<Notice>{choose.error}</Notice>{/if}

	<header>
		<h1 class="page-title">{mascot.label}. {mascot.tagline}</h1>
		<p class="soft-text mt-2">Elle suit ton compte : tes couleurs, ton avatar et ton icône, sur tous tes appareils.</p>
	</header>

	<div class="choices">
		{#each roster as entry (entry.name)}
			<button
				type="button"
				disabled={choose.pending}
				aria-pressed={entry.name === mascot.name}
				onclick={() => choose.run(entry.name)}
			>
				<IconChoice {entry} active={entry.name === mascot.name} />
			</button>
		{/each}
	</div>

	{#if !isNative}
		<section class="stack">
			<h2 class="section-title mx-0!">L’icône sur ton écran d’accueil</h2>
			<p class="soft-text">
				Ton téléphone garde l’icône du jour de l’installation. Pour la changer, retire HomeQuest de l’écran d’accueil
				puis ajoute-la à nouveau depuis le navigateur.
			</p>
		</section>
	{/if}
</div>

<style>
	.scene {
		padding: calc(env(safe-area-inset-top) + 14px) 16px 14px;
		border-radius: 0 0 34px 34px;
		background: linear-gradient(var(--scene-from), var(--scene-to));
	}

	.scene :global(.icon-button) {
		position: absolute;
	}

	.stage {
		display: grid;
		justify-items: center;
		gap: 16px;
		padding-top: 6px;
	}

	.stage > :global(.bubble) {
		max-width: calc(100% - 120px);
		text-align: center;
	}

	.body {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 26px;
		padding: 24px 16px 28px;
	}

	@media (min-width: 768px) {
		.scene,
		.body {
			max-width: 560px;
			margin-inline: auto;
		}

		.scene {
			margin-top: calc(env(safe-area-inset-top) + 24px);
			padding-top: 14px;
			border-radius: 34px;
		}
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 2px;
	}

	.choices button {
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition: transform 90ms ease-out;
	}

	.choices button:active {
		transform: scale(0.94);
	}

	.choices button:focus-visible {
		border-radius: 20px;
		outline: 3px solid var(--hero-line);
	}
</style>
