<script lang="ts">
	let {
		name,
		options,
		value = $bindable(options[0]),
		label = 'Emoji'
	}: { name: string; options: string[]; value?: string; label?: string } = $props();
</script>

<fieldset>
	<legend class="label">{label}</legend>
	<div class="flex flex-wrap items-center gap-2">
		{#each options as option (option)}
			<button
				type="button"
				class={[
					'grid size-11 place-items-center rounded-2xl border-2 border-b-4 text-2xl transition-transform active:translate-y-0.5',
					value === option ? 'border-sage-500 bg-sage-100' : 'border-cream-200 bg-white'
				]}
				aria-pressed={value === option}
				onclick={() => (value = option)}
			>
				{option}
			</button>
		{/each}
		<input
			class="input size-11 p-0 text-center text-2xl"
			{name}
			bind:value
			maxlength="16"
			aria-label="Autre emoji"
		/>
	</div>
</fieldset>
