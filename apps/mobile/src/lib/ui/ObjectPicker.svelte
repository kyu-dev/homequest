<script lang="ts">
	import ItemIcon from '../brand/icons/ItemIcon.svelte';
	import { toObjectName, type ItemIconName } from '../brand/icons/objects.ts';

	let {
		label,
		name,
		options,
		value = $bindable()
	}: { label: string; name: string; options: ItemIconName[]; value: ItemIconName } = $props();

	const selected = $derived(toObjectName(value) ?? value);
	const choices = $derived(options.includes(selected) ? options : [selected, ...options]);
</script>

<div class="picker" role="radiogroup" aria-label={label}>
	{#each choices as option (option)}
		<label class={[option === selected && 'active']}>
			<input
				type="radio"
				{name}
				value={option}
				checked={option === selected}
				aria-label={option}
				onchange={() => (value = option)}
			/>
			<ItemIcon icon={option} size={34} />
		</label>
	{/each}
</div>

<style>
	.picker {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(54px, 1fr));
		gap: 7px 8px;
	}

	label {
		position: relative;
		display: grid;
		place-items: center;
		height: 54px;
		margin-bottom: 3px;
		border-radius: 17px;
		background: var(--surface);
		box-shadow:
			inset 0 0 0 2px var(--line),
			0 3px 0 var(--line);
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 90ms ease-out,
			box-shadow 90ms ease-out;
	}

	label:active {
		transform: translateY(3px);
		box-shadow: inset 0 0 0 2px var(--line);
	}

	.active {
		background: var(--hero-soft);
		box-shadow:
			inset 0 0 0 3px var(--hero-500),
			0 3px 0 var(--hero-600);
	}

	label:has(:focus-visible) {
		outline: 3px solid var(--hero-line);
		outline-offset: 3px;
	}

	input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
</style>
