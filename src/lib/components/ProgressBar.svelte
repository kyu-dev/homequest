<script lang="ts">
	let {
		value,
		max,
		tone = 'sage',
		size = 'md',
		label
	}: { value: number; max: number; tone?: 'sage' | 'honey' | 'lavender'; size?: 'sm' | 'md' | 'lg'; label?: string } = $props();

	const percent = $derived(max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0);
	const fills = {
		sage: 'from-sage-500 to-[#6fbf93]',
		honey: 'from-honey-400 to-[#ffd47a]',
		lavender: 'from-lavender-500 to-lavender-400'
	};
	const heights = { sm: 'h-2.5', md: 'h-4', lg: 'h-6' };
</script>

<div
	class={['relative overflow-hidden rounded-full bg-cream-200/80 shadow-[inset_0_2px_3px_rgb(45_49_46/0.08)]', heights[size]]}
	role="progressbar"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={max}
	aria-valuenow={value}
>
	<div
		class={['relative h-full overflow-hidden rounded-full bg-gradient-to-r transition-[width] duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]', fills[tone]]}
		style:width="{percent}%"
		style:min-width={percent > 0 ? '0.75rem' : '0'}
	>
		{#if size !== 'sm'}
			<span
				class="absolute inset-0 animate-shimmer opacity-25 motion-reduce:animate-none"
				style:background-image="repeating-linear-gradient(-45deg, white 0 8px, transparent 8px 16px)"
				style:background-size="32px 100%"
			></span>
		{/if}
		<span class="absolute inset-x-2 top-[18%] h-[28%] rounded-full bg-white/45"></span>
	</div>
</div>
