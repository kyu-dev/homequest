<script lang="ts">
	import { fade, scale } from 'svelte/transition';
	import Mascot from './Mascot.svelte';

	let { emoji, title, subtitle, onclose }: { emoji: string; title: string; subtitle: string; onclose: () => void } = $props();

	$effect(() => {
		const timer = setTimeout(onclose, 2800);
		return () => clearTimeout(timer);
	});
</script>

<button class="fixed inset-0 z-50 grid place-items-center bg-charcoal/40 px-6 backdrop-blur-sm" transition:fade={{ duration: 150 }} onclick={onclose} aria-label="Fermer">
	<div class="card relative w-full max-w-xs overflow-hidden bg-linear-to-b from-lavender-100 to-white pt-6 pb-7 text-center" in:scale={{ start: 0.7, duration: 350 }}>
		<Mascot mood="celebrate" size={130} class="mx-auto" />
		<p class="absolute top-5 right-6 animate-wiggle text-4xl">{emoji}</p>
		<p class="mt-2 text-2xl font-black text-lavender-600">{title}</p>
		<p class="mt-1 font-bold text-charcoal-soft">{subtitle}</p>
	</div>
</button>
