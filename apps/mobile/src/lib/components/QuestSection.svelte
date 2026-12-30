<script lang="ts">
	import type { ItemIconName } from '#lib/brand/icons/objects.ts';
	import type { MascotName } from '#lib/brand/mascots/types.ts';
	import Button from '#lib/ui/Button.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import QuestCard from '#lib/ui/QuestCard.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';

	type Quest = {
		id: string;
		title: string;
		description: string;
		icon: ItemIconName;
		currentCount: number;
		targetCount: number;
		bonusPoints: number;
	};

	let {
		quests,
		mascot,
		pendingId,
		onadvance,
		onremove
	}: {
		quests: Quest[];
		mascot: MascotName;
		pendingId: string | null;
		onadvance: (quest: { id: string; currentCount: number }) => void;
		onremove: (id: string) => void;
	} = $props();

	let removing = $state<Quest | null>(null);
	let sheetOpen = $state(false);

	function askRemoval(quest: Quest) {
		removing = quest;
		sheetOpen = true;
	}

	function confirmRemoval() {
		sheetOpen = false;
		if (removing) onremove(removing.id);
	}
</script>

<section class="stack">
	<header class="flex items-center justify-between gap-3">
		<h2 class="section-title">Quêtes</h2>
		<Button href="/rewards/quests/new" size="s" variant="secondary" glyph="plus">Quête</Button>
	</header>
	{#each quests as quest (quest.id)}
		<QuestCard
			title={quest.title}
			detail={quest.description}
			object={quest.icon}
			current={quest.currentCount}
			target={quest.targetCount}
			bonus={quest.bonusPoints}
		>
			{#snippet corner()}
				<IconButton tone="quiet" glyph="trash" label="Abandonner « {quest.title} »" onclick={() => askRemoval(quest)} />
			{/snippet}
			{#snippet action()}
				<Button size="s" glyph="plus" loading={pendingId === quest.id} onclick={() => onadvance(quest)}>1</Button>
			{/snippet}
		</QuestCard>
	{:else}
		<p class="soft-text mx-1">
			Un défi à relever à deux, comme « 5 lessives cette semaine », avec un bonus de points à la clé.
		</p>
	{/each}
</section>

<Sheet
	bind:open={sheetOpen}
	{mascot}
	title="Abandonner « {removing?.title} » ?"
	text="L’avancement de la quête sera perdu, vos points restent."
>
	<Button variant="danger" size="l" block onclick={confirmRemoval}>Abandonner la quête</Button>
	<Button variant="ghost" block onclick={() => (sheetOpen = false)}>Non, on continue</Button>
</Sheet>
