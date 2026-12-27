<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Snippet } from 'svelte';
	import { askForPasskey, PasskeyError, type PasskeyPurpose } from '#lib/passkey.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';

	let {
		action = '',
		purpose,
		label,
		variant = 'primary',
		onfail,
		children
	}: {
		action?: string;
		purpose: PasskeyPurpose;
		label: string;
		variant?: 'primary' | 'secondary';
		onfail?: (message: string) => void;
		children?: Snippet;
	} = $props();

	let submitting = $state(false);
	let error = $state<string | null>(null);

	function fail(message: string) {
		submitting = false;
		if (onfail) onfail(message);
		else error = message;
	}

	const submit = enhance(async ({ formData, cancel }) => {
		submitting = true;
		error = null;
		try {
			formData.set('credential', await askForPasskey(purpose, formData));
		} catch (cause) {
			cancel();
			fail(cause instanceof PasskeyError ? cause.message : 'Ça n’a pas marché. Réessaie dans un instant.');
			return;
		}
		return async ({ result, update }) => {
			if (result.type === 'failure') return fail(String(result.data?.error));
			await update({ reset: false });
			submitting = false;
		};
	});
</script>

<form method="POST" {action} {@attach submit}>
	{@render children?.()}
	{#if error}<Notice>{error}</Notice>{/if}
	<Button type="submit" size="l" block {variant} loading={submitting}>{label}</Button>
</form>

<style>
	form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 22px;
	}
</style>
