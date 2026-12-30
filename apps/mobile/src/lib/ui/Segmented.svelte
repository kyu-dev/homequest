<script lang="ts" generics="T extends string">
	let {
		options,
		value = $bindable(),
		label,
		name
	}: { options: { value: T; label: string; hint?: string }[]; value: T; label: string; name?: string } = $props();

	const uid = $props.id();
	const index = $derived(
		Math.max(
			0,
			options.findIndex((option) => option.value === value)
		)
	);
</script>

<div class="segmented" role="radiogroup" aria-label={label} style:--count={options.length} style:--index={index}>
	<span class="thumb"></span>
	{#each options as option (option.value)}
		<label class={[option.value === value && 'active']}>
			<input type="radio" name={name ?? uid} value={option.value} bind:group={value} />
			<span class="label">{option.label}</span>
			{#if option.hint}<span class="hint">{option.hint}</span>{/if}
		</label>
	{/each}
</div>

<style>
	.segmented {
		position: relative;
		display: grid;
		grid-template-columns: repeat(var(--count), minmax(0, 1fr));
		padding: 5px;
		border-radius: var(--radius-m);
		background: var(--sunken);
	}

	.thumb {
		position: absolute;
		top: 5px;
		bottom: 8px;
		left: 5px;
		width: calc((100% - 10px) / var(--count));
		border-radius: 14px;
		background: var(--surface);
		box-shadow: 0 3px 0 var(--line-strong);
		transform: translateX(calc(100% * var(--index)));
		transition: transform 320ms var(--spring);
	}

	label {
		position: relative;
		display: grid;
		place-items: center;
		gap: 2px;
		min-height: 42px;
		padding: 0 6px 3px;
		color: var(--ink-soft);
		font: 700 0.9375rem/1.1 var(--type-display);
		text-align: center;
		cursor: pointer;
		transition: color 160ms ease-out;
	}

	.hint {
		font: 600 0.75rem/1.1 var(--type-body);
	}

	.active {
		color: var(--hero-text);
	}

	input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	label:has(:focus-visible) {
		border-radius: 14px;
		outline: 3px solid var(--hero-line);
	}

	@media (prefers-reduced-motion: reduce) {
		.thumb {
			transition: none;
		}
	}
</style>
