<script lang="ts">
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import AppIcon from '#lib/brand/AppIcon.svelte';
	import { findMascot, roster } from '#lib/brand/roster.ts';
	import IconChoice from '#lib/components/IconChoice.svelte';
	import Button from '#lib/ui/Button.svelte';
	import type { PageProps } from './$types';

	type InstallPromptEvent = Event & { prompt: () => Promise<void> };

	let { data }: PageProps = $props();

	let installPrompt = $state<InstallPromptEvent | null>(null);

	const mascot = $derived(findMascot(data.mascot));

	const steps = {
		ios: ['Ouvre cette page dans Safari.', 'Touche Partager, puis « Sur l’écran d’accueil ».', 'Ouvre HomeQuest depuis son icône et entre dans ton compte.'],
		android: ['Ouvre cette page dans Chrome.', 'Touche le menu ⋮, puis « Installer l’application ».', 'Ouvre HomeQuest depuis son icône.'],
		desktop: ['Ouvre cette page sur ton téléphone.', 'Ajoute-la à ton écran d’accueil.', 'Ouvre HomeQuest depuis son icône.']
	};

	function keepPrompt(event: Event) {
		event.preventDefault();
		installPrompt = event as InstallPromptEvent;
	}

	async function install() {
		await installPrompt?.prompt();
		installPrompt = null;
	}
</script>

<svelte:head>
	<title>Installer HomeQuest</title>
</svelte:head>

<svelte:window onbeforeinstallprompt={keepPrompt} />

<main>
	<div class="scene">
		<Wordmark height={28} />
		<AppIcon name={mascot.name} size={148} />
	</div>

	<div class="body">
		<header>
			<h1 class="page-title">{data.memberName ? `L’icône de ${data.memberName}` : 'Choisis ton icône'}</h1>
			<p class="soft-text mt-2">C’est elle qui s’installera sur ton écran d’accueil.</p>
		</header>

		{#if !data.memberName}
			<nav class="choices" aria-label="Icônes">
				{#each roster as entry (entry.name)}
					<a href="/install?mascot={entry.name}" data-sveltekit-reload data-sveltekit-preload-data="false" aria-current={entry.name === mascot.name ? 'true' : undefined}>
						<IconChoice {entry} active={entry.name === mascot.name} />
					</a>
				{/each}
			</nav>
		{/if}

		{#if installPrompt}
			<Button size="l" block onclick={install}>Installer HomeQuest</Button>
		{:else}
			<ol>
				{#each steps[data.platform] as step (step)}<li>{step}</li>{/each}
			</ol>
		{/if}
		{#if data.memberName}<Button variant="secondary" block href="/members/mascot">Changer ma mascotte</Button>{/if}
		<Button variant="ghost" block href="/">Continuer dans le navigateur</Button>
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
		gap: 26px;
		padding: calc(env(safe-area-inset-top) + 26px) 16px 34px;
		border-radius: 0 0 34px 34px;
		background: linear-gradient(var(--scene-from), var(--scene-to));
		color: var(--on-scene);
	}

	.body {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 26px;
		padding: 26px 16px calc(env(safe-area-inset-bottom) + 24px);
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 2px;
	}

	.choices a {
		text-decoration: none;
	}

	.choices a:focus-visible {
		border-radius: 20px;
		outline: 3px solid var(--hero-line);
	}

	ol {
		display: grid;
		gap: 12px;
		counter-reset: step;
	}

	li {
		display: flex;
		align-items: center;
		gap: 12px;
		font: 600 1.0625rem/1.35 var(--type-body);
		counter-increment: step;
	}

	li::before {
		content: counter(step);
		display: grid;
		flex-shrink: 0;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 12px;
		background: var(--hero-soft);
		color: var(--hero-text);
		font: 800 1.0625rem/1 var(--type-display);
	}
</style>
