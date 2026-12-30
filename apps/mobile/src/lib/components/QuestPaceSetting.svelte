<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { QUESTS_PER_WEEK, type QuestPace } from '@homequest/domain';
	import { createAction } from '#lib/api/action.svelte.ts';
	import { api, send } from '#lib/api/client.ts';
	import Notice from '#lib/ui/Notice.svelte';
	import Segmented from '#lib/ui/Segmented.svelte';

	let { pace }: { pace: QuestPace } = $props();

	const options: { value: QuestPace; label: string; hint: string }[] = [
		{ value: 'off', label: 'Jamais', hint: 'Aucune' },
		{ value: 'calm', label: 'Tranquille', hint: `${QUESTS_PER_WEEK.calm} / sem.` },
		{ value: 'normal', label: 'Normal', hint: `${QUESTS_PER_WEEK.normal} / sem.` },
		{ value: 'full', label: 'À fond', hint: '1 / jour' }
	];

	let chosen = $derived(pace);

	const save = createAction(async (next: QuestPace) => {
		chosen = next;
		try {
			await send(api.quests.pace.$put({ json: { pace: next } }));
		} catch (cause) {
			chosen = pace;
			throw cause;
		}
		await refreshAll();
	});
</script>

<section class="stack">
	<h2 class="section-title">Quêtes surprises</h2>
	<p class="soft-text mx-1">
		Un défi à relever ensemble avant l’heure, lancé quand vous ne l’attendez pas. Un changement compte dès demain.
	</p>
	{#if save.error}<Notice>{save.error}</Notice>{/if}
	<Segmented label="Rythme des quêtes surprises" {options} bind:value={() => chosen, (next) => save.run(next)} />
</section>
