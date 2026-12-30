<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { MascotName } from '@homequest/domain';
	import Mascot from '#lib/brand/mascots/Mascot.svelte';
	import Bubble from '#lib/ui/Bubble.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';

	let {
		title,
		mascot,
		onback,
		children
	}: { title: string; mascot: MascotName; onback: () => void; children: Snippet } = $props();
</script>

<header>
	<IconButton glyph="back" label="Retour" onclick={onback} />
	<h1 class="page-title">{title}</h1>
</header>
<div class="guide">
	<Mascot name={mascot} size={104} />
	<Bubble>{@render children()}</Bubble>
</div>

<style>
	header {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.guide {
		display: grid;
		grid-template-columns: 104px minmax(0, 1fr);
		align-items: center;
		gap: 14px;
	}
</style>
