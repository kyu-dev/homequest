<script lang="ts">
	import IconButton from './IconButton.svelte';

	let {
		value = $bindable(),
		min = 0,
		max = 999,
		step = 1,
		label,
		unit,
		name
	}: {
		value: number;
		min?: number;
		max?: number;
		step?: number;
		label: string;
		unit?: string;
		name?: string;
	} = $props();
</script>

<div class="stepper" role="group" aria-label={label}>
	<IconButton
		glyph="minus"
		label="Diminuer"
		disabled={value <= min}
		onclick={() => (value = Math.max(min, value - step))}
	/>
	<output aria-live="polite">
		{value}{#if unit}<small>{unit}</small>{/if}
	</output>
	<IconButton
		glyph="plus"
		label="Augmenter"
		disabled={value >= max}
		onclick={() => (value = Math.min(max, value + step))}
	/>
	{#if name}<input type="hidden" {name} {value} />{/if}
</div>

<style>
	.stepper {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	output {
		display: inline-flex;
		align-items: baseline;
		justify-content: center;
		gap: 6px;
		min-width: 96px;
		color: var(--ink);
		font: 900 1.75rem/1 var(--type-display);
		font-variant-numeric: tabular-nums;
	}

	small {
		color: var(--ink-soft);
		font-size: 0.9375rem;
		font-weight: 700;
	}
</style>
