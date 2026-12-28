<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Glyph from '../brand/icons/Glyph.svelte';

	let {
		label,
		hint,
		error,
		value = $bindable(''),
		...rest
	}: { label: string; hint?: string; error?: string | undefined; value?: string | number } & Omit<
		HTMLInputAttributes,
		'value'
	> = $props();

	const id = $props.id();
</script>

<div class={['field', error && 'invalid']}>
	<label for={id}>{label}</label>
	<input
		{id}
		bind:value
		aria-invalid={error ? 'true' : undefined}
		aria-describedby={error || hint ? `${id}-note` : undefined}
		{...rest}
	/>
	{#if error}
		<p id="{id}-note" class="note"><Glyph name="close" size={16} weight={3.4} />{error}</p>
	{:else if hint}
		<p id="{id}-note" class="note">{hint}</p>
	{/if}
</div>

<style>
	.field {
		display: grid;
		gap: 8px;
	}

	label {
		color: var(--ink);
		font: 700 0.9375rem/1.2 var(--type-display);
	}

	input {
		width: 100%;
		min-width: 0;
		min-height: 54px;
		appearance: none;
		padding: 0 18px;
		border: 2px solid var(--line);
		border-radius: var(--radius-m);
		background: var(--surface);
		color: var(--ink);
		font: 600 1.0625rem/1.2 var(--type-body);
		transition:
			border-color 140ms ease-out,
			box-shadow 140ms ease-out;
	}

	input::placeholder {
		color: var(--ink-soft);
		opacity: 0.75;
	}

	input:focus {
		border-color: var(--hero-500);
		box-shadow: 0 0 0 4px var(--hero-soft);
		outline: none;
	}

	.note {
		display: flex;
		align-items: center;
		gap: 5px;
		margin: 0;
		color: var(--ink-soft);
		font: 500 0.875rem/1.35 var(--type-body);
	}

	.invalid input {
		border-color: var(--alert);
	}

	.invalid input:focus {
		box-shadow: 0 0 0 4px var(--alert-soft);
	}

	.invalid .note {
		color: var(--alert-text);
		font-weight: 600;
	}
</style>
