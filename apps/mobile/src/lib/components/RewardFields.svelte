<script lang="ts">
	import { REWARD_ICONS } from '@homequest/domain';
	import Field from '#lib/ui/Field.svelte';
	import ObjectPicker from '#lib/ui/ObjectPicker.svelte';

	let { initial }: { initial: { title: string; description: string; icon: string; costPoints: number } } = $props();

	let icon = $derived(initial.icon);
</script>

<Field label="Quoi ?" name="title" value={initial.title} maxlength={60} required placeholder="Soirée pizza" />
<section class="stack">
	<h2 class="field-title">Son dessin</h2>
	<ObjectPicker label="Dessin" name="icon" options={REWARD_ICONS} bind:value={icon} />
</section>
<Field
	label="Un détail ?"
	name="description"
	value={initial.description}
	maxlength={200}
	hint="Facultatif."
	placeholder="Celle du coin, avec un film"
/>
<Field
	label="Combien de points ?"
	name="costPoints"
	type="number"
	inputmode="numeric"
	min={1}
	max={100000}
	value={initial.costPoints}
	required
	hint="Une journée bien remplie rapporte autour de 50 points."
/>
