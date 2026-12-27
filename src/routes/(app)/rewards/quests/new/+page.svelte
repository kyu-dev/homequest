<script lang="ts">
	import EmojiPicker from '#lib/components/EmojiPicker.svelte';
	import SubmitForm from '#lib/components/SubmitForm.svelte';
	import { QUEST_EMOJIS } from '#lib/constants.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Nouvelle quête · HomeQuest</title>
</svelte:head>

<a href="/rewards" class="mb-2 inline-block font-bold text-charcoal-soft">← Récompenses</a>
<h1 class="mb-4 text-2xl font-black">Nouvelle quête</h1>

<SubmitForm error={form?.error} label="Lancer la quête">
	<div>
		<label class="label" for="title">Titre</label>
		<input class="input" id="title" name="title" maxlength="60" required placeholder="5 lessives cette semaine" />
	</div>
	<EmojiPicker name="iconEmoji" options={QUEST_EMOJIS} />
	<div>
		<label class="label" for="description">Description (optionnel)</label>
		<textarea class="input" id="description" name="description" maxlength="200" rows="2"></textarea>
	</div>
	<div class="grid grid-cols-2 gap-3">
		<div>
			<label class="label" for="targetCount">Objectif</label>
			<input class="input" id="targetCount" name="targetCount" type="number" inputmode="numeric" min="1" max="1000" value="5" required />
		</div>
		<div>
			<label class="label" for="bonusPoints">Bonus ✨</label>
			<input class="input" id="bonusPoints" name="bonusPoints" type="number" inputmode="numeric" min="0" max="10000" value="50" required />
		</div>
	</div>
</SubmitForm>
