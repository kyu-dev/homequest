<script lang="ts">
	import type { MascotName } from '../brand/mascots/types.ts';
	import Avatar from './Avatar.svelte';
	import Pill from './Pill.svelte';

	let {
		members,
		streak,
		points,
		href
	}: { members: { name: string; avatar: MascotName }[]; streak: number; points: number; href?: string } = $props();
</script>

<header class="bar">
	<svelte:element this={href ? 'a' : 'div'} class="members" {href} aria-label={href ? 'Notre foyer' : undefined}>
		{#each members as member, index (index)}<Avatar name={member.avatar} size={40} label={member.name} />{/each}
	</svelte:element>
	<Pill tone="flame" object="flame" title="Série du foyer">{streak}</Pill>
	<Pill tone="spark" object="spark" title="Cagnotte commune">{points}</Pill>
</header>

<style>
	.bar {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.members {
		display: flex;
		margin-right: auto;
		padding-left: 3px;
	}

	.members > :global(* + *) {
		margin-left: -8px;
	}
</style>
