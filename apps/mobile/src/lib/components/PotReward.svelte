<script lang="ts">
	import type { ItemIconName } from '#lib/brand/icons/objects.ts';
	import Button from '#lib/ui/Button.svelte';
	import IconButton from '#lib/ui/IconButton.svelte';
	import RewardCard from '#lib/ui/RewardCard.svelte';

	type Reward = {
		id: string;
		title: string;
		description: string;
		icon: ItemIconName;
		costPoints: number;
		pinned: boolean;
		lastRedemptionId: string | null;
	};

	let {
		reward,
		balance,
		redeeming = false,
		pinning = false,
		onredeem,
		onpin
	}: {
		reward: Reward;
		balance: number;
		redeeming?: boolean;
		pinning?: boolean;
		onredeem: (reward: { id: string; lastRedemptionId: string | null }) => void;
		onpin: (reward: { id: string; pinned: boolean }) => void;
	} = $props();
</script>

<RewardCard
	title={reward.title}
	detail={reward.description}
	object={reward.icon}
	cost={reward.costPoints}
	{balance}
	pinned={reward.pinned}
	href="/rewards/{reward.id}"
>
	{#snippet corner()}
		<IconButton
			tone="quiet"
			glyph="pin"
			pressed={reward.pinned}
			disabled={pinning}
			label="Épingler « {reward.title} » comme objectif"
			onclick={() => onpin(reward)}
		/>
	{/snippet}
	{#snippet action()}
		<Button variant="spark" size="s" block loading={redeeming} onclick={() => onredeem(reward)}>
			Débloquer pour {reward.costPoints}
		</Button>
	{/snippet}
</RewardCard>
