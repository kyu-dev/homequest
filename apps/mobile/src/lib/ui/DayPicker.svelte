<script lang="ts">
	let { value = $bindable([]), name }: { value?: number[]; name?: string } = $props();

	const days = [
		{ id: 1, short: 'L', long: 'Lundi' },
		{ id: 2, short: 'M', long: 'Mardi' },
		{ id: 3, short: 'M', long: 'Mercredi' },
		{ id: 4, short: 'J', long: 'Jeudi' },
		{ id: 5, short: 'V', long: 'Vendredi' },
		{ id: 6, short: 'S', long: 'Samedi' },
		{ id: 0, short: 'D', long: 'Dimanche' }
	];

	function toggle(id: number) {
		value = value.includes(id) ? value.filter((day) => day !== id) : [...value, id];
	}
</script>

<div class="days" role="group" aria-label="Jours de la semaine">
	{#each days as day (day.id)}
		<button
			type="button"
			class={[value.includes(day.id) && 'active']}
			aria-label={day.long}
			aria-pressed={value.includes(day.id)}
			onclick={() => toggle(day.id)}
		>
			{day.short}
		</button>
	{/each}
	{#if name}
		{#each value as day (day)}<input type="hidden" {name} value={day} />{/each}
	{/if}
</div>

<style>
	.days {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 6px;
	}

	button {
		height: 44px;
		margin: 0 0 3px;
		padding: 0;
		border: 0;
		border-radius: 14px;
		background: var(--surface);
		box-shadow:
			inset 0 0 0 2px var(--line),
			0 3px 0 var(--line);
		color: var(--ink-soft);
		font: 800 1rem/1 var(--type-display);
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 90ms ease-out,
			box-shadow 90ms ease-out;
	}

	.active {
		background: var(--hero-500);
		box-shadow:
			inset 0 2px 0 rgb(255 255 255 / 0.36),
			0 3px 0 var(--hero-600);
		color: var(--on-hero);
	}

	button:active {
		transform: translateY(3px);
		box-shadow: inset 0 0 0 2px var(--line);
	}

	button:focus-visible {
		outline: 3px solid var(--hero-line);
		outline-offset: 3px;
	}
</style>
