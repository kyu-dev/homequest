<script lang="ts">
	import { goto } from '$app/navigation';
	import { QUEST_ICONS } from '@homequest/domain';
	import { api, send } from '#lib/api/client.ts';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import Field from '#lib/ui/Field.svelte';
	import ObjectPicker from '#lib/ui/ObjectPicker.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import Stepper from '#lib/ui/Stepper.svelte';

	let icon = $state('trophy');
	let targetCount = $state(5);
	let bonusPoints = $state(50);

	async function create(form: FormData) {
		await send(
			api.rewards.quests.$post({
				json: {
					title: String(form.get('title')),
					description: String(form.get('description')),
					icon,
					targetCount,
					bonusPoints
				}
			})
		);
		await goto('/rewards', { refreshAll: true });
	}
</script>

<svelte:head>
	<title>Nouvelle quête · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title="Nouvelle quête" back="/rewards" />
	<SubmitForm label="Lancer la quête" onsubmit={create}>
		<Field label="Quel défi ?" name="title" maxlength={60} required placeholder="5 lessives cette semaine" />
		<section class="stack">
			<h2 class="field-title">Son dessin</h2>
			<ObjectPicker label="Dessin" name="icon" options={QUEST_ICONS} bind:value={icon} />
		</section>
		<Field label="Un détail ?" name="description" maxlength={200} hint="Facultatif." />
		<section class="stack">
			<h2 class="field-title">Combien de fois ?</h2>
			<Stepper label="Objectif" name="targetCount" bind:value={targetCount} min={1} max={1000} unit="fois" />
		</section>
		<section class="stack">
			<h2 class="field-title">Quel bonus à la fin ?</h2>
			<Stepper label="Bonus" name="bonusPoints" bind:value={bonusPoints} min={0} max={10000} step={10} unit="points" />
		</section>
	</SubmitForm>
</div>
