<script lang="ts">
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import { QUEST_ICONS } from '#lib/constants.ts';
	import Field from '#lib/ui/Field.svelte';
	import ObjectPicker from '#lib/ui/ObjectPicker.svelte';
	import PageHeader from '#lib/ui/PageHeader.svelte';
	import Stepper from '#lib/ui/Stepper.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	let icon = $state('trophy');
	let targetCount = $state(5);
	let bonusPoints = $state(50);
</script>

<svelte:head>
	<title>Nouvelle quête · HomeQuest</title>
</svelte:head>

<div class="app-screen">
	<PageHeader title="Nouvelle quête" back="/rewards" />
	<SubmitForm error={form?.error} label="Lancer la quête">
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
