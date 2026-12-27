<script lang="ts">
	import { fade, scale } from 'svelte/transition';

	let { emoji, title, subtitle, onclose }: { emoji: string; title: string; subtitle: string; onclose: () => void } = $props();

	$effect(() => {
		const timer = setTimeout(onclose, 2800);
		return () => clearTimeout(timer);
	});
</script>

<button class="fixed inset-0 z-50 grid place-items-center bg-charcoal/40 px-6 backdrop-blur-sm" transition:fade={{ duration: 150 }} onclick={onclose} aria-label="Fermer">
	<div class="card w-full max-w-xs py-8 text-center" in:scale={{ start: 0.7, duration: 350 }}>
		<p class="animate-wiggle text-7xl">{emoji}</p>
		<p class="mt-4 text-2xl font-black text-sage-600">{title}</p>
		<p class="mt-1 font-bold text-charcoal-soft">{subtitle}</p>
	</div>
</button>
