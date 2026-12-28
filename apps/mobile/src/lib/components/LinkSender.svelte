<script lang="ts">
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, send, webOrigin } from '#lib/api/client.ts';
	import { FriendlyError } from '#lib/errors.ts';
	import { canShare, share } from '#lib/native/share.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';

	let { memberId, label, message, lifetime }: { memberId: string; label: string; message: string; lifetime: string } =
		$props();

	let link = $state<string | null>(null);
	let copied = $state(false);
	let shareable = $state(canShare());

	const create = createAction(async () => {
		const { token } = await send(api.auth.account.invites.$post({ json: { memberId } }));
		link = `${webOrigin()}/join/${token}`;
		copied = false;
		if (shareable) await shareLink(link);
	});

	const copy = createAction(async (url: string) => {
		await navigator.clipboard.writeText(url).catch(() => {
			throw new FriendlyError('Copie impossible ici. Sélectionne le lien et copie-le à la main.');
		});
		copied = true;
	});

	async function shareLink(url: string) {
		shareable = await share({ text: message, url });
	}
</script>

{#if link}
	{const url = $derived(link)}
	<div class="ready">
		<b>Le lien est prêt</b>
		<code>{url}</code>
		<small>{lifetime}</small>
	</div>
	{#if copy.error}<Notice>{copy.error}</Notice>{/if}
	<div class="actions">
		{#if shareable}<Button block size="l" onclick={() => shareLink(url)}>Envoyer le lien</Button>{/if}
		<Button
			block
			variant={shareable ? 'secondary' : 'primary'}
			glyph={copied ? 'check' : undefined}
			onclick={() => copy.run(url)}
		>
			{copied ? 'Lien copié' : 'Copier le lien'}
		</Button>
	</div>
{:else}
	<div class="actions">
		{#if create.error}<Notice>{create.error}</Notice>{/if}
		<Button size="l" block loading={create.pending} onclick={() => create.run()}>{label}</Button>
	</div>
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

	.actions {
		display: grid;
		gap: 10px;
	}
</style>
