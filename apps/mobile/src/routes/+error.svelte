<script lang="ts">
	import { page } from '$app/state';
	import { DEFAULT_MASCOT } from '@homequest/domain';
	import Button from '#lib/ui/Button.svelte';
	import EmptyState from '#lib/ui/EmptyState.svelte';

	const title = $derived(page.status === 404 ? 'Rien à cette adresse' : 'Ça a coincé');
</script>

<svelte:head>
	<title>Oups · HomeQuest</title>
</svelte:head>

<main>
	<EmptyState mascot={page.data.mascot ?? DEFAULT_MASCOT} mood="nudge" {title} text={page.error?.message ?? ''}>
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
		padding: calc(env(safe-area-inset-top) + 16px) 16px 16px;
	}
</style>
