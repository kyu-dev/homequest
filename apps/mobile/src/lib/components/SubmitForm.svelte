<script lang="ts">
	import type { Snippet } from 'svelte';
	import { createAction } from '#lib/api/action.svelte.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';

	let {
		label,
		variant = 'primary',
		size = 'l',
		onsubmit,
		onfail,
		children
	}: {
		label: string;
		variant?: 'primary' | 'secondary';
		size?: 'm' | 'l';
		onsubmit: (form: FormData) => Promise<void>;
		onfail?: (message: string) => void;
		children?: Snippet;
	} = $props();

	const submission = createAction((form: FormData) => onsubmit(form));

	async function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		await submission.run(new FormData(event.currentTarget));
		if (submission.error) onfail?.(submission.error);
	}
</script>

<form onsubmit={submit}>
	{@render children?.()}
	{#if submission.error && !onfail}<Notice>{submission.error}</Notice>{/if}
	<Button type="submit" {size} block {variant} loading={submission.pending}>{label}</Button>
</form>

<style>
	form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 24px;
	}
</style>
