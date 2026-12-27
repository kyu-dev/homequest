<script lang="ts">
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import type { RosterEntry } from '#lib/brand/roster.ts';
	import Button from '#lib/ui/Button.svelte';

	let { mascot }: { mascot: RosterEntry } = $props();
</script>

<div class="page">
	<Wordmark height={34} />
	<div class="stage"><Mascot name={mascot.name} size={286} label="{mascot.label}, la mascotte HomeQuest" /></div>
	<h2>La maison,<br />en équipe.</h2>
	<p>Partagez les tâches, remplissez la cagnotte à deux, puis faites-vous plaisir.</p>
	<div class="actions">
		<Button block size="l">Créer notre foyer</Button>
		<Button block size="l" variant="secondary">J’ai déjà un compte</Button>
	</div>
</div>

<style>
	.page {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		padding: 66px 22px 24px;
		background: linear-gradient(var(--scene-from), var(--scene-to) 43%, var(--surface) 43.1%);
		color: var(--on-scene);
		text-align: center;
	}

	.stage {
		margin-top: 12px;
	}

	h2 {
		margin: 12px 0 0;
		color: var(--ink);
		font: 900 2.375rem/0.98 var(--type-display);
	}

	p {
		margin: 12px 0 0;
		color: var(--ink-soft);
		font: 500 1.0625rem/1.4 var(--type-body);
		text-wrap: balance;
	}

	.actions {
		display: grid;
		gap: 8px;
		width: 100%;
		margin-top: auto;
	}
</style>
