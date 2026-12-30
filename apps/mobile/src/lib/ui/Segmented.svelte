<script lang="ts" generics="T extends string">
	let {
		options,
		value = $bindable(),
		label,
		name
	}: { options: { value: T; label: string; hint?: string }[]; value: T; label: string; name?: string } = $props();

	const uid = $props.id();
	const index = $derived(options.findIndex((option) => option.value === value));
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
		grid-auto-columns: minmax(0, 1fr);
		grid-auto-flow: column;
		padding: 5px 5px 8px;
		border-radius: var(--radius-m);
		background: var(--sunken);
	}

	.thumb {
		position: absolute;
		inset: 5px auto 8px 5px;
		width: calc((100% - 10px) / var(--count));
		border-radius: 14px;
		background: var(--hero-soft);
		box-shadow:
			inset 0 0 0 2px var(--hero-line),
			0 3px 0 var(--hero-line);
		transform: translateX(calc(100% * var(--index)));
		transition: transform 260ms var(--settle);
	}

	label {
		position: relative;
		display: grid;
		place-content: center;
		gap: 4px;
		min-height: 39px;
		padding: 10px 4px;
		border-radius: 14px;
		color: var(--ink-soft);
		font: 700 0.9375rem/1.1 var(--type-display);
		text-align: center;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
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
		outline: 3px solid var(--hero-line);
		outline-offset: 3px;
	}

	@media (prefers-reduced-motion: reduce) {
		.thumb {
			transition: none;
		}
	}
</style>
