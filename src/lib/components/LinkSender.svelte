<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';

	let { label, message, lifetime }: { label: string; message: string; lifetime: string } = $props();

	let submitting = $state(false);
	let error = $state<string | null>(null);
	let link = $state<string | null>(null);
	let copied = $state(false);
	let canShare = $state(false);

	$effect(() => {
		canShare = typeof navigator.share === 'function';
	});

	const create = enhance(() => {
		submitting = true;
		error = null;
		return async ({ result }) => {
			submitting = false;
			if (result.type !== 'success') {
				error = result.type === 'failure' ? String(result.data?.error) : 'Ça a coincé de notre côté. Réessaie dans un instant.';
				return;
			}
			link = `${page.url.origin}/join/${result.data?.token}`;
			copied = false;
			if (canShare) await share();
		};
	});

	async function share() {
		if (!link) return;
		try {
			await navigator.share({ text: message, url: link });
		} catch (cause) {
			if (cause instanceof Error && ['AbortError', 'NotAllowedError'].includes(cause.name)) return;
			canShare = false;
		}
	}

	async function copy() {
		if (!link) return;
		try {
			await navigator.clipboard.writeText(link);
			copied = true;
		} catch {
			error = 'Copie impossible ici. Sélectionne le lien et copie-le à la main.';
		}
	}
</script>

{#if link}
	<div class="ready">
		<b>Le lien est prêt</b>
		<code>{link}</code>
		<small>{lifetime}</small>
	</div>
	{#if error}<Notice>{error}</Notice>{/if}
	<div class="actions">
		{#if canShare}<Button block size="l" onclick={share}>Envoyer le lien</Button>{/if}
		<Button block variant={canShare ? 'secondary' : 'primary'} glyph={copied ? 'check' : undefined} onclick={copy}>{copied ? 'Lien copié' : 'Copier le lien'}</Button>
	</div>
{:else}
	<form method="POST" action="?/link" {@attach create}>
		{#if error}<Notice>{error}</Notice>{/if}
		<Button type="submit" size="l" block loading={submitting}>{label}</Button>
	</form>
{/if}

<style>
	.ready {
		display: grid;
		gap: 8px;
		padding: 16px;
		border-radius: var(--radius-l);
		background: var(--hero-soft);
	}

	b {
		font: 800 1.125rem/1.2 var(--type-display);
	}

	code {
		overflow: hidden;
		color: var(--hero-text);
		font: 600 0.9375rem/1.3 var(--type-body);
		text-overflow: ellipsis;
		white-space: nowrap;
		user-select: all;
	}

	small {
		color: var(--ink-soft);
		font: 500 0.875rem/1.35 var(--type-body);
	}

	.actions,
	form {
		display: grid;
		gap: 10px;
	}
</style>
