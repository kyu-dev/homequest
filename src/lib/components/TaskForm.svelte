<script lang="ts">
	import { ROOM_ICONS, ROOMS, TASK_ICONS, type TaskSuggestion } from '#lib/constants.ts';
	import { describeRecurrence, toRecurrence, type RecurrenceType } from '#lib/recurrence.ts';
	import Chip from '#lib/ui/Chip.svelte';
	import DayPicker from '#lib/ui/DayPicker.svelte';
	import Field from '#lib/ui/Field.svelte';
	import ObjectPicker from '#lib/ui/ObjectPicker.svelte';
	import Segmented from '#lib/ui/Segmented.svelte';
	import Stepper from '#lib/ui/Stepper.svelte';

	type TaskFormValues = {
		title: string;
		room: string;
		icon: string;
		points: number;
		recurrenceType: RecurrenceType;
		recurrenceInterval: number;
		recurrenceDays: number[];
		nextDueOn: string;
	};

	let {
		initial,
		suggestions = [],
		dueLabel
	}: { initial: TaskFormValues; suggestions?: TaskSuggestion[]; dueLabel: string } = $props();

	let title = $derived(initial.title);
	let room = $derived(initial.room);
	let icon = $derived(initial.icon);
	let points = $derived(initial.points);
	let recurrenceType = $derived<string>(initial.recurrenceType);
	let recurrenceInterval = $derived(initial.recurrenceInterval);
	let recurrenceDays = $derived(initial.recurrenceDays);

	const recurrenceOptions: { value: RecurrenceType; label: string }[] = [
		{ value: 'once', label: 'Une fois' },
		{ value: 'every_n_days', label: 'Jours' },
		{ value: 'weekly_days', label: 'Semaine' },
		{ value: 'monthly', label: 'Mois' }
	];

	const summary = $derived(
		recurrenceType === 'weekly_days' && recurrenceDays.length === 0
			? 'Choisis au moins un jour.'
			: describeRecurrence(toRecurrence({ recurrenceType, recurrenceInterval, recurrenceDaysJson: JSON.stringify(recurrenceDays) }))
	);
	const unit = $derived(recurrenceType === 'monthly' ? 'mois' : recurrenceInterval > 1 ? 'jours' : 'jour');

	function applySuggestion(suggestion: TaskSuggestion) {
		title = suggestion.title;
		room = suggestion.room;
		icon = suggestion.icon;
		points = suggestion.points;
		recurrenceType = suggestion.recurrenceType;
		recurrenceInterval = suggestion.recurrenceInterval;
		recurrenceDays = suggestion.recurrenceDays;
	}
</script>

{#if suggestions.length > 0}
	<section class="stack">
		<h2 class="field-title">Pour aller vite</h2>
		<div class="scroller">
			{#each suggestions as suggestion (suggestion.title)}
				<Chip object={suggestion.icon} active={title === suggestion.title} onclick={() => applySuggestion(suggestion)}>{suggestion.title}</Chip>
			{/each}
		</div>
	</section>
{/if}

<Field label="Quoi ?" name="title" bind:value={title} maxlength={60} required placeholder="Laver la vaisselle" />

<section class="stack">
	<h2 class="field-title">Son dessin</h2>
	<ObjectPicker label="Dessin" name="icon" options={TASK_ICONS} bind:value={icon} />
</section>

<section class="stack">
	<h2 class="field-title">Où ?</h2>
	<div class="rooms">
		{#each ROOMS as option (option)}
			<Chip object={ROOM_ICONS[option]} active={room === option} onclick={() => (room = option)}>{option}</Chip>
		{/each}
	</div>
	<input type="hidden" name="room" value={room} />
</section>

<section class="stack">
	<h2 class="field-title">Quand ?</h2>
	<Segmented label="Rythme" name="recurrenceType" bind:value={recurrenceType} options={recurrenceOptions} />
	{#if recurrenceType === 'every_n_days' || recurrenceType === 'monthly'}
		<Stepper label="Intervalle" name="recurrenceInterval" bind:value={recurrenceInterval} min={1} max={365} {unit} />
	{:else if recurrenceType === 'weekly_days'}
		<DayPicker name="recurrenceDays" bind:value={recurrenceDays} />
	{/if}
	<p class="soft-text text-center" aria-live="polite">{summary}</p>
</section>

<Field label={dueLabel} name="nextDueOn" type="date" value={initial.nextDueOn} required />

<section class="stack">
	<h2 class="field-title">Ça vaut combien ?</h2>
	<Stepper label="Points" name="points" bind:value={points} min={5} max={100} step={5} unit="points" />
</section>

<style>
	.scroller {
		display: flex;
		gap: 8px;
		margin-inline: -16px;
		padding-inline: 16px;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.scroller > :global(*) {
		flex-shrink: 0;
	}

	.rooms {
		display: flex;
		flex-wrap: wrap;
		gap: 7px 8px;
	}
</style>
