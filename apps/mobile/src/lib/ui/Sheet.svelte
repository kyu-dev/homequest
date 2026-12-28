<script lang="ts">
	import type { Snippet } from 'svelte';
	import Mascot from '../brand/mascots/Mascot.svelte';
	import type { MascotName } from '../brand/mascots/types.ts';

	let {
		open = $bindable(false),
		mascot,
		title,
		text,
		children
	}: { open?: boolean; mascot: MascotName; title: string; text: string; children: Snippet } = $props();

	const uid = $props.id();
	let dialog: HTMLDialogElement;

	$effect(() => {
		if (open) dialog.showModal();
		else dialog.close();
	});

	function closeFromBackdrop(event: MouseEvent) {
		if (event.target === dialog) open = false;
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} aria-labelledby="{uid}-title" onclose={() => (open = false)} onclick={closeFromBackdrop}>
	<div class="sheet">
		<Mascot name={mascot} mood="nudge" size={120} />
		<h2 id="{uid}-title">{title}</h2>
		<p>{text}</p>
		<div class="actions">{@render children()}</div>
	</div>
</dialog>

<style>
	dialog {
		width: 100%;
		max-width: 480px;
		margin: auto auto 0;
		padding: 0;
		border: 0;
		border-radius: 34px 34px 0 0;
		background: var(--surface);
		color: var(--ink);
	}

	dialog[open] {
		animation: rise 320ms var(--settle);
	}

	dialog::backdrop {
		background: oklch(0.2 0.05 var(--tint, 293) / 0.55);
	}

	.sheet {
		display: grid;
		justify-items: center;
		padding: 24px 20px calc(20px + env(safe-area-inset-bottom));
		text-align: center;
	}

	h2 {
		margin: 12px 0 0;
		font: 900 1.625rem/1.1 var(--type-display);
		text-wrap: balance;
		overflow-wrap: anywhere;
	}

	p {
		margin: 8px 0 20px;
		color: var(--ink-soft);
		font: 500 1.0625rem/1.4 var(--type-body);
		text-wrap: balance;
	}

	.actions {
		display: grid;
		gap: 8px;
		width: 100%;
	}

	@keyframes rise {
		from {
			transform: translateY(100%);
		}
	}

	@media (min-width: 560px) {
		dialog {
			margin: auto;
			border-radius: 34px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		dialog[open] {
			animation: none;
		}
	}
</style>
