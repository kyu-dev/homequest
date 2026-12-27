<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Snippet } from 'svelte';
	import FormMessage from '#lib/components/FormMessage.svelte';

	let { action = '', error, label, children }: { action?: string; error?: string | null; label: string; children: Snippet } = $props();
	let submitting = $state(false);

	const submit = enhance(() => {
		submitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			submitting = false;
		};
	});
</script>

<form method="POST" {action} class="flex flex-col gap-5" {@attach submit}>
	{@render children()}
	<FormMessage {error} />
	<button class="btn btn-primary text-lg" disabled={submitting}>{label}</button>
</form>
