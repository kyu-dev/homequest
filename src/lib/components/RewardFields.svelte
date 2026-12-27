<script lang="ts">
	import EmojiPicker from '#lib/components/EmojiPicker.svelte';
	import { REWARD_EMOJIS } from '#lib/constants.ts';

	let { initial }: { initial: { title: string; description: string; iconEmoji: string; costPoints: number } } = $props();
</script>

<div>
	<label class="label" for="title">Titre</label>
	<input class="input" id="title" name="title" value={initial.title} maxlength="60" required placeholder="Soirée pizza" />
</div>
<EmojiPicker name="iconEmoji" options={REWARD_EMOJIS} value={initial.iconEmoji} />
<div>
	<label class="label" for="description">Description (optionnel)</label>
	<textarea class="input" id="description" name="description" maxlength="200" rows="2">{initial.description}</textarea>
</div>
<div>
	<label class="label" for="costPoints">Coût en points ✨</label>
	<input class="input" id="costPoints" name="costPoints" type="number" inputmode="numeric" min="1" max="100000" value={initial.costPoints} required />
</div>
