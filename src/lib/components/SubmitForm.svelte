<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Snippet } from 'svelte';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';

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

<form method="POST" {action} {@attach submit}>
	{@render children()}
	{#if error}<Notice>{error}</Notice>{/if}
	<Button type="submit" size="l" block loading={submitting}>{label}</Button>
</form>

<style>
	form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 24px;
	}
</style>
