<script lang="ts">
	import { page } from '$app/state';
	import type { MascotName } from '#lib/brand/mascots/types.ts';
	import type { Platform } from '#lib/server/look.ts';
	import Button from '#lib/ui/Button.svelte';

	let { platform, mascot, isProtected }: { platform: Platform; mascot: MascotName; isProtected: boolean } = $props();

	const link = $derived(`${page.url.origin}/install?mascot=${mascot}`);
	let copied = $state(false);

	async function copyLink() {
		await navigator.clipboard.writeText(link);
		copied = true;
	}
</script>

<div class="steps">
	{#if platform === 'ios'}
		<p>L’iPhone fige l’icône au moment de l’installation. Pour en changer, il faut réinstaller l’app, tes données restent dans le foyer.</p>
		<ol>
			<li>Copie ce lien et ouvre-le dans Safari.</li>
			<li>Touche Partager, puis « Sur l’écran d’accueil ».</li>
			<li>Supprime l’ancienne icône et reconnecte-toi avec {isProtected ? 'Face ID' : 'le mot de passe du foyer'}.</li>
		</ol>
		<Button variant="secondary" block glyph={copied ? 'check' : undefined} onclick={copyLink}>{copied ? 'Lien copié' : 'Copier le lien'}</Button>
	{:else if platform === 'android'}
		<p>Chrome te propose la nouvelle icône dans les jours qui suivent. Pour l’avoir tout de suite, désinstalle l’app puis réinstalle-la depuis cette page.</p>
		<Button variant="secondary" block href="/install?mascot={mascot}">Page d’installation</Button>
	{:else}
		<p>Sur ordinateur, réinstalle l’app pour changer son icône. Sur téléphone, ouvre cette page depuis l’appareil.</p>
		<Button variant="secondary" block href="/install?mascot={mascot}">Page d’installation</Button>
	{/if}
</div>

<style>
	.steps {
		display: grid;
		gap: 14px;
		color: var(--ink-soft);
		font: 500 1rem/1.45 var(--type-body);
	}

	ol {
		display: grid;
		gap: 10px;
		counter-reset: step;
	}

	li {
		display: grid;
		grid-template-columns: 30px minmax(0, 1fr);
		align-items: start;
		gap: 10px;
		color: var(--ink);
		counter-increment: step;
	}

	li::before {
		content: counter(step);
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		margin-top: -3px;
		border-radius: 11px;
		background: var(--hero-soft);
		color: var(--hero-text);
		font: 800 1rem/1 var(--type-display);
	}
</style>
