<script lang="ts">
	import AppIcon from '#lib/brand/AppIcon.svelte';
	import type { RosterEntry } from '#lib/brand/roster.ts';

	let { entry, active }: { entry: RosterEntry; active: boolean } = $props();
</script>

<span class={['choice', active && 'active']}>
	<span class="frame"><AppIcon name={entry.name} size={60} class="icon" /></span>
	{entry.label}
</span>

<style>
	.choice {
		display: grid;
		justify-items: center;
		gap: 7px;
		color: var(--ink-soft);
		font: 700 0.875rem/1.1 var(--type-display);
	}

	.frame {
		padding: 5px;
		border-radius: 22px;
		transition:
			box-shadow 160ms ease-out,
			transform 320ms var(--spring);
	}

	.frame :global(.icon) {
		display: block;
		width: 100%;
		height: auto;
	}

	.active {
		color: var(--hero-text);
	}

	.active .frame {
		box-shadow: 0 0 0 4px var(--hero-500);
	}
</style>
