<script lang="ts">
	import type { Snippet } from 'svelte';
	import { createAction } from '#lib/api/action.svelte.ts';
	import Button from '#lib/ui/Button.svelte';
	import Notice from '#lib/ui/Notice.svelte';

	let {
		label,
		size = 'l',
		onsubmit,
		children
	}: {
		label: string;
		size?: 'm' | 'l';
		onsubmit: (form: FormData) => Promise<void>;
		children?: Snippet;
	} = $props();

	const submission = createAction((form: FormData) => onsubmit(form));

	async function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		await submission.run(new FormData(event.currentTarget));
	}
</script>

<form onsubmit={submit}>
	{@render children?.()}
	{#if submission.error}<Notice>{submission.error}</Notice>{/if}
	<Button type="submit" {size} block loading={submission.pending}>{label}</Button>
</form>

<style>
	form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 24px;
	}
</style>
