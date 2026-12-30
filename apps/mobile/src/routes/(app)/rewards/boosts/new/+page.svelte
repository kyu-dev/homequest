<script lang="ts">
	import { goto } from '$app/navigation';
	import { addDays, QUEST_ICONS, ROOM_ICONS, ROOMS, zonedTimeToMs } from '@homequest/domain';
	import { api, send } from '#lib/api/client.ts';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import Chip from '#lib/ui/Chip.svelte';
	import Field from '#lib/ui/Field.svelte';
	import ObjectPicker from '#lib/ui/ObjectPicker.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import Segmented from '#lib/ui/Segmented.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let icon = $state('flame');
	let multiplier = $state('2');
	let room = $state<string | null>(null);
	let day = $state('today');

	const multiplierOptions = [
		{ value: '2', label: '×2' },
		{ value: '3', label: '×3' },
		{ value: '4', label: '×4' }
	];
	const dayOptions = [
		{ value: 'today', label: 'Aujourd’hui' },
		{ value: 'tomorrow', label: 'Demain' }
	];

	async function create(form: FormData) {
		const endDay = day === 'today' ? data.today : addDays(data.today, 1);
		const endsAt = zonedTimeToMs(endDay, String(form.get('time')), data.household.timezone);
		await send(
			api.boosts.$post({
				json: { title: String(form.get('title')), icon, multiplier: Number(multiplier), room, endsAt }
			})
		);
		await goto('/rewards', { refreshAll: true });
	}
</script>

<svelte:head>
	<title>Nouveau bonus · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title="Nouveau bonus" back="/rewards" />
	<SubmitForm label="Lancer le bonus" onsubmit={create}>
		<Field label="Quel coup de boost ?" name="title" maxlength={60} required placeholder="Avant 18 h, points doublés" />
		<section class="stack">
			<h2 class="field-title">Son dessin</h2>
			<ObjectPicker label="Dessin" name="icon" options={QUEST_ICONS} bind:value={icon} />
		</section>
		<section class="stack">
			<h2 class="field-title">Les points sont multipliés par</h2>
			<Segmented label="Multiplicateur" name="multiplier" bind:value={multiplier} options={multiplierOptions} />
		</section>
		<section class="stack">
			<h2 class="field-title">Pour quelles tâches ?</h2>
			<div class="rooms">
				<Chip active={room === null} onclick={() => (room = null)}>Toute la maison</Chip>
				{#each ROOMS as option (option)}
					<Chip object={ROOM_ICONS[option]} active={room === option} onclick={() => (room = option)}>{option}</Chip>
				{/each}
			</div>
		</section>
		<section class="stack">
			<h2 class="field-title">Jusqu’à quand ?</h2>
			<Segmented label="Jour de fin" name="day" bind:value={day} options={dayOptions} />
			<Field label="Heure de fin" name="time" type="time" value="18:00" required />
		</section>
	</SubmitForm>
</div>

<style>
	.rooms {
		display: flex;
		flex-wrap: wrap;
		gap: 7px 8px;
	}
</style>
