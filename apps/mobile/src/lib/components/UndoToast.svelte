<script lang="ts">
	import { fly } from 'svelte/transition';
	import type { MascotName } from '#lib/brand/mascots/types.ts';
	import Toast from '#lib/ui/Toast.svelte';
	import type { Undoable } from './undo-toast.svelte.ts';

	let { toast, mascot }: { toast: Undoable | null; mascot: MascotName } = $props();
</script>

{#if toast}
	{const current = $derived(toast)}
	<div class="toast" transition:fly={{ y: 30, duration: 260 }}>
		<Toast {mascot} action="Annuler" onaction={current.undo}>{current.text}</Toast>
	</div>
{/if}

<style>
	.toast {
		position: fixed;
		z-index: 40;
		right: 14px;
		bottom: calc(env(safe-area-inset-bottom) + 84px);
		left: calc(var(--sidebar) + 14px);
		max-width: 452px;
		margin: 0 auto;

		@media (min-width: 768px) {
			bottom: calc(env(safe-area-inset-bottom) + 24px);
		}
	}
</style>
