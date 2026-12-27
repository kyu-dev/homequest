<script lang="ts">
	import { enhance } from '$app/forms';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import { findMascot, roster } from '#lib/brand/roster.ts';
	import IconChoice from '#lib/components/IconChoice.svelte';
	import IconSteps from '#lib/components/IconSteps.svelte';
	import Bubble from '#lib/ui/Bubble.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import Notice from '#lib/ui/Notice.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const mascot = $derived(findMascot(data.mascot));
	const mood = $derived(form && 'changed' in form ? 'cheer' : 'happy');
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
	{#if form && 'error' in form}<Notice>{form.error}</Notice>{/if}

	<header>
		<h1 class="page-title">{mascot.label}. {mascot.tagline}</h1>
		<p class="soft-text mt-2">Elle suit ton compte : tes couleurs, ton avatar et ton icône, sur tous tes appareils.</p>
	</header>

	<form method="POST" class="choices" {@attach enhance()}>
		{#each roster as entry (entry.name)}
			<button name="mascot" value={entry.name} aria-pressed={entry.name === mascot.name}><IconChoice {entry} active={entry.name === mascot.name} /></button>
		{/each}
	</form>

	<section class="stack">
		<h2 class="section-title mx-0!">L’icône sur ton écran d’accueil</h2>
		<IconSteps platform={data.platform} mascot={mascot.name} isProtected={data.isProtected} />
	</section>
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
