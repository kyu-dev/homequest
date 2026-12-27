<script lang="ts">
	import { characters } from '../brand/mascots/characters.ts';
	import type { MascotName } from '../brand/mascots/types.ts';
	import { portraits } from '../brand/portraits.ts';

	let { name, size = 44, label }: { name: MascotName; size?: number; label?: string } = $props();

	const portrait = $derived(portraits[name]);
	const Character = $derived(characters[name]);
</script>

<span
	class="avatar"
	style:width="{size}px"
	style:height="{size}px"
	style:background="linear-gradient({portrait.from}, {portrait.to})"
	role={label ? 'img' : undefined}
	aria-label={label}
>
	<svg viewBox={portrait.frame} aria-hidden="true"><Character mood="happy" gaze={{ x: 0.35, y: 0.1 }} /></svg>
</span>

<style>
	.avatar {
		display: inline-block;
		flex-shrink: 0;
		overflow: hidden;
		border-radius: 50%;
		box-shadow: 0 0 0 3px var(--surface);
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
		transform: translateY(5%) scale(0.95);
	}
</style>
