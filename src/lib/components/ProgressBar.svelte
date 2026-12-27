<script lang="ts">
	let { value, max, tone = 'sage' }: { value: number; max: number; tone?: 'sage' | 'honey' } = $props();

	const percent = $derived(max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0);
</script>

<div class="h-4 overflow-hidden rounded-full bg-cream-200" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
	<div
		class={['relative h-full rounded-full transition-[width] duration-700 ease-out', tone === 'honey' ? 'bg-honey-400' : 'bg-sage-500']}
		style:width="{percent}%"
	>
		<span class="absolute inset-x-2 top-1 h-1 rounded-full bg-white/40"></span>
	</div>
</div>
