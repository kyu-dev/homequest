<script lang="ts">
	import { mascotNames, type MascotName } from '../brand/mascots/types.ts';
	import { roster } from '../brand/roster.ts';
	import Avatar from './Avatar.svelte';

	let { label, name = 'mascot', value = $bindable() }: { label: string; name?: string; value: MascotName } = $props();

	const labels = Object.fromEntries(roster.map((entry) => [entry.name, entry.label]));
</script>

<div class="picker" role="radiogroup" aria-label={label}>
	{#each mascotNames as mascot (mascot)}
		<label class={[mascot === value && 'active']}>
			<input type="radio" {name} value={mascot} bind:group={value} />
			<span class="ring"><Avatar name={mascot} size={50} /></span>
			{labels[mascot]}
		</label>
	{/each}
</div>

<style>
	.picker {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 4px;
	}

	label {
		position: relative;
		display: grid;
		justify-items: center;
		gap: 6px;
		color: var(--ink-soft);
		font: 700 0.8125rem/1.1 var(--type-display);
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.ring {
		display: grid;
		border-radius: 50%;
		box-shadow: 0 0 0 3px transparent;
		transition:
			box-shadow 160ms ease-out,
			transform 320ms var(--spring);
	}

	.active {
		color: var(--hero-text);
	}

	.active .ring {
		box-shadow: 0 0 0 6px var(--hero-500);
		transform: scale(0.94);
	}

	label:has(:focus-visible) {
		border-radius: 14px;
		outline: 3px solid var(--hero-line);
		outline-offset: 4px;
	}

	input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}
</style>
