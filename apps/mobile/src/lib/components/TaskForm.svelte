<script lang="ts">
	import {
		describeRecurrence,
		EFFORT_LEVELS,
		EFFORT_POINTS,
		effortFromPoints,
		ROOM_ICONS,
		ROOMS,
		TASK_ICONS,
		type EffortLevel,
		type Recurrence,
		type RecurrenceType,
		type TaskSuggestion
	} from '@homequest/domain';
	import Chip from '#lib/ui/Chip.svelte';
	import DayPicker from '#lib/ui/DayPicker.svelte';
	import Field from '#lib/ui/Field.svelte';
	import ObjectPicker from '#lib/ui/ObjectPicker.svelte';
	import Segmented from '#lib/ui/Segmented.svelte';
	import Stepper from '#lib/ui/Stepper.svelte';
	import Switch from '#lib/ui/Switch.svelte';
	import { toRecurrence } from './task-form.ts';

	type TaskFormValues = {
		title: string;
		room: string;
		icon: string;
		points: number;
		recurrence: Recurrence;
		nextDueOn: string;
		shared: boolean;
	};

	let {
		initial,
		suggestions = [],
		dueLabel
	}: { initial: TaskFormValues; suggestions?: TaskSuggestion[]; dueLabel: string } = $props();

	const intervalOf = (recurrence: Recurrence) => ('interval' in recurrence ? recurrence.interval : 1);
	const daysOf = (recurrence: Recurrence) => ('days' in recurrence ? recurrence.days : []);

	let title = $derived(initial.title);
	let room = $derived(initial.room);
	let icon = $derived(initial.icon);
	let effort = $derived<EffortLevel>(effortFromPoints(initial.points));
	let recurrenceType = $derived<string>(initial.recurrence.type);
	let recurrenceInterval = $derived(intervalOf(initial.recurrence));
	let recurrenceDays = $derived(daysOf(initial.recurrence));
	let shared = $derived(initial.shared);

	const recurrenceOptions: { value: RecurrenceType; label: string }[] = [
		{ value: 'once', label: 'Une fois' },
		{ value: 'every_n_days', label: 'Jours' },
		{ value: 'weekly_days', label: 'Semaine' },
		{ value: 'monthly', label: 'Mois' }
	];

	const effortOptions = EFFORT_LEVELS.map(({ value, label, points }) => ({ value, label, hint: `${points} pts` }));

	const summary = $derived(
		recurrenceType === 'weekly_days' && recurrenceDays.length === 0
			? 'Choisis au moins un jour.'
			: describeRecurrence(toRecurrence(recurrenceType, recurrenceInterval, recurrenceDays))
	);
	const unit = $derived(recurrenceType === 'monthly' ? 'mois' : recurrenceInterval > 1 ? 'jours' : 'jour');

	function applySuggestion(suggestion: TaskSuggestion) {
		title = suggestion.title;
		room = suggestion.room;
		icon = suggestion.icon;
		effort = effortFromPoints(suggestion.points);
		recurrenceType = suggestion.recurrence.type;
		recurrenceInterval = intervalOf(suggestion.recurrence);
		recurrenceDays = daysOf(suggestion.recurrence);
	}
</script>

{#if suggestions.length > 0}
	<section class="stack">
		<h2 class="field-title">Pour aller vite</h2>
		<div class="scroller">
			{#each suggestions as suggestion (suggestion.title)}
				<Chip object={suggestion.icon} active={title === suggestion.title} onclick={() => applySuggestion(suggestion)}>
					{suggestion.title}
				</Chip>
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
<input type="hidden" name="seenDueOn" value={initial.nextDueOn} />

<section class="stack">
	<h2 class="field-title">Avec qui ?</h2>
	<Switch label="À deux : un seul le fait pour tous" name="shared" bind:checked={shared} />
</section>

<section class="stack">
	<h2 class="field-title">Ça vaut combien ?</h2>
	<Segmented label="Niveau d’effort" name="effort" bind:value={effort} options={effortOptions} />
	<input type="hidden" name="points" value={EFFORT_POINTS[effort]} />
</section>

<style>
	.scroller {
		display: flex;
		gap: 8px;
		margin-inline: -16px;
		padding-inline: 16px;
		overflow-x: auto;
		scrollbar-width: none;

		@media (min-width: 768px) {
			flex-wrap: wrap;
		}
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
