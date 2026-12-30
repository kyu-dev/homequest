<script lang="ts">
	import { EFFORT_LEVELS, type EffortLevel } from '@homequest/domain';
	import type { ObjectName } from '#lib/brand/icons/objects.ts';
	import Button from '#lib/ui/Button.svelte';
	import Chip from '#lib/ui/Chip.svelte';
	import DayPicker from '#lib/ui/DayPicker.svelte';
	import Field from '#lib/ui/Field.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import Segmented from '#lib/ui/Segmented.svelte';

	const rooms: { label: string; object: ObjectName }[] = [
		{ label: 'Linge', object: 'laundry' },
		{ label: 'Cuisine', object: 'pot' },
		{ label: 'Salle de bain', object: 'bath' },
		{ label: 'Chambre', object: 'bed' },
		{ label: 'Salon', object: 'sofa' },
		{ label: 'Entrée', object: 'key' }
	];

	let title = $state('Lancer une lessive');
	let room = $state('Linge');
	let rhythm = $state('week');
	let days = $state([3, 0]);
	let effort = $state<EffortLevel>('medium');
</script>

<div class="page">
	<header>
		<IconButton glyph="back" label="Retour" />
		<h2>Nouvelle tâche</h2>
	</header>

	<Field label="Quoi ?" bind:value={title} />

	<section>
		<h3>Où ?</h3>
		<div class="rooms">
			{#each rooms as item (item.label)}
				<Chip object={item.object} active={room === item.label} onclick={() => (room = item.label)}>{item.label}</Chip>
			{/each}
		</div>
	</section>

	<section>
		<h3>Quand ?</h3>
		<Segmented
			label="Rythme"
			bind:value={rhythm}
			options={[
				{ value: 'once', label: 'Une fois' },
				{ value: 'week', label: 'Semaine' },
				{ value: 'month', label: 'Mois' }
			]}
		/>
		<DayPicker bind:value={days} />
	</section>

	<section>
		<h3>Ça vaut combien ?</h3>
		<Segmented
			label="Niveau d’effort"
			bind:value={effort}
			options={EFFORT_LEVELS.map(({ value, label, points }) => ({ value, label: `${points} pts`, hint: label }))}
		/>
	</section>
</div>

<footer><Button block size="l">Ajouter au foyer</Button></footer>

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		flex: 1;
		align-content: start;
		gap: 20px;
		min-height: 0;
		padding: 54px 18px 0;
	}

	header {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	h2 {
		margin: 0;
		font: 900 1.625rem/1.1 var(--type-display);
	}

	h3 {
		margin: 0;
		font: 700 0.9375rem/1.2 var(--type-display);
	}

	section {
		display: grid;
		gap: 10px;
		min-width: 0;
	}

	.rooms {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	footer {
		padding: 14px 18px 24px;
	}
</style>
