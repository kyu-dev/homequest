<script lang="ts">
	import IconButton from './IconButton.svelte';

	let { title, back }: { title: string; back: string } = $props();
</script>

<header>
	<IconButton glyph="back" label="Retour" href={back} />
	<h1 class="page-title">{title}</h1>
</header>

<style>
	header {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	h1 {
		min-width: 0;
		overflow-wrap: anywhere;
	}
</style>
