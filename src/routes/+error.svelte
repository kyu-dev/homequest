<script lang="ts">
	import { page } from '$app/state';
	import { DEFAULT_MASCOT } from '#lib/brand/mascots/types.ts';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';

	const missing = $derived(page.status === 404);
</script>

<svelte:head>
	<title>Oups · HomeQuest</title>
</svelte:head>

<main>
	<EmptyState
		mascot={page.data.mascot ?? DEFAULT_MASCOT}
		mood="nudge"
		title={missing ? 'Rien à cette adresse' : 'Ça a coincé de notre côté'}
		text={missing ? 'La page a peut-être été supprimée ou rangée ailleurs.' : 'Réessaie dans un instant.'}
	>
		<Button href="/">Retour à l’accueil</Button>
	</EmptyState>
</main>

<style>
	main {
		display: grid;
		align-items: center;
		max-width: 480px;
		min-height: 100dvh;
		margin: 0 auto;
		padding: 16px;
	}
</style>
