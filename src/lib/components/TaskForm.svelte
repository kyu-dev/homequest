<script lang="ts">
	import EmojiPicker from '#lib/components/EmojiPicker.svelte';
	import { ROOMS, TASK_EMOJIS, type TaskSuggestion } from '#lib/constants.ts';
	import { WEEKDAY_SHORT_LABELS } from '#lib/dates.ts';
	import type { RecurrenceType } from '#lib/recurrence.ts';

	type TaskFormValues = {
		title: string;
		room: string;
		iconEmoji: string;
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
	let iconEmoji = $derived(initial.iconEmoji);
	let points = $derived(initial.points);
	let recurrenceType = $derived(initial.recurrenceType);
	let recurrenceInterval = $derived(initial.recurrenceInterval);
	let recurrenceDays = $derived(initial.recurrenceDays);

	const recurrenceOptions: { value: RecurrenceType; label: string }[] = [
		{ value: 'every_n_days', label: 'Tous les N jours' },
		{ value: 'weekly_days', label: 'Certains jours' },
		{ value: 'monthly', label: 'Mensuelle' },
		{ value: 'once', label: 'Une fois' }
	];
	const weekdayOrder = [1, 2, 3, 4, 5, 6, 0];

	function applySuggestion(suggestion: TaskSuggestion) {
		title = suggestion.title;
		room = suggestion.room;
		iconEmoji = suggestion.iconEmoji;
		points = suggestion.points;
		recurrenceType = suggestion.recurrenceType;
		recurrenceInterval = suggestion.recurrenceInterval;
		recurrenceDays = suggestion.recurrenceDays;
	}

	function toggleDay(day: number) {
		recurrenceDays = recurrenceDays.includes(day)
			? recurrenceDays.filter((value) => value !== day)
			: [...recurrenceDays, day];
	}
</script>

{#if suggestions.length > 0}
	<section>
		<p class="label">Suggestions rapides</p>
		<div class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
			{#each suggestions as suggestion (suggestion.title)}
				<button type="button" class={['chip shrink-0', title === suggestion.title && 'chip-active']} onclick={() => applySuggestion(suggestion)}>
					{suggestion.iconEmoji} {suggestion.title}
				</button>
			{/each}
		</div>
	</section>
{/if}

<div>
	<label class="label" for="title">Titre</label>
	<input class="input" id="title" name="title" bind:value={title} maxlength="60" required placeholder="Laver la vaisselle" />
</div>

<EmojiPicker name="iconEmoji" options={TASK_EMOJIS} bind:value={iconEmoji} />

<div class="grid grid-cols-2 gap-3">
	<div>
		<label class="label" for="room">Pièce</label>
		<select class="input" id="room" name="room" bind:value={room}>
			{#each ROOMS as option (option)}
				<option value={option}>{option}</option>
			{/each}
		</select>
	</div>
	<div>
		<label class="label" for="points">Points ✨</label>
		<input class="input" id="points" name="points" type="number" inputmode="numeric" min="1" max="100" bind:value={points} required />
	</div>
</div>

<fieldset>
	<legend class="label">Récurrence</legend>
	<div class="grid grid-cols-2 gap-2">
		{#each recurrenceOptions as option (option.value)}
			<label class={['chip justify-center', recurrenceType === option.value && 'chip-active']}>
				<input class="sr-only" type="radio" name="recurrenceType" value={option.value} bind:group={recurrenceType} />
				{option.label}
			</label>
		{/each}
	</div>

	{#if recurrenceType === 'every_n_days' || recurrenceType === 'monthly'}
		<label class="mt-3 flex items-center gap-3 font-bold">
			Tous les
			<input class="input w-20 text-center" name="recurrenceInterval" type="number" inputmode="numeric" min="1" max="365" bind:value={recurrenceInterval} required />
			{recurrenceType === 'monthly' ? 'mois' : recurrenceInterval === 1 ? 'jour' : 'jours'}
		</label>
	{:else if recurrenceType === 'weekly_days'}
		<div class="mt-3 flex justify-between gap-1">
			{#each weekdayOrder as day (day)}
				<label class={['grid size-11 place-items-center rounded-full border-2 border-b-4 text-xs font-black', recurrenceDays.includes(day) ? 'border-sage-600 bg-sage-500 text-white' : 'border-cream-200 bg-white text-charcoal-soft']}>
					<input class="sr-only" type="checkbox" name="recurrenceDays" value={day} checked={recurrenceDays.includes(day)} onchange={() => toggleDay(day)} />
					{WEEKDAY_SHORT_LABELS[day]}
				</label>
			{/each}
		</div>
	{/if}
</fieldset>

<div>
	<label class="label" for="nextDueOn">{dueLabel}</label>
	<input class="input" id="nextDueOn" name="nextDueOn" type="date" value={initial.nextDueOn} required />
</div>
