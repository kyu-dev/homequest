<script lang="ts">
	import BottomNav from '#lib/ui/BottomNav.svelte';
	import QuestCard from '#lib/ui/QuestCard.svelte';
	import RewardCard from '#lib/ui/RewardCard.svelte';
	import StreakWeek from '#lib/ui/StreakWeek.svelte';
	import TopBar from '#lib/ui/TopBar.svelte';
	import { members, navigation } from './sample.ts';

	let loads = $state(3);
</script>

<div class="page">
	<TopBar {members} streak={12} points={235} />
	<StreakWeek count={12} done={[true, true, true, true, false, false, false]} today={4} />
	<section>
		<h2>Récompenses</h2>
		<RewardCard title="Soirée pizza" object="pizza" cost={200} balance={235} />
		<RewardCard title="Week-end surprise" object="suitcase" cost={600} balance={235} pinned />
	</section>
	<section>
		<h2>Quête en cours</h2>
		<QuestCard
			title="5 lessives"
			object="laundry"
			current={loads}
			target={5}
			bonus={50}
			onadvance={() => (loads = loads >= 5 ? 0 : loads + 1)}
		/>
	</section>
</div>

<BottomNav items={navigation} current="rewards" />

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		flex: 1;
		align-content: start;
		gap: 16px;
		min-height: 0;
		padding: 50px 16px 18px;
		overflow-y: auto;
		scrollbar-width: none;
	}

	section {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 10px;
	}

	h2 {
		margin: 0 4px;
		font: 800 1.25rem/1.1 var(--type-display);
	}
</style>
