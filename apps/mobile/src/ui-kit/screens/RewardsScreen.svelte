<script lang="ts">
	import Button from '#lib/ui/Button.svelte';
	import MainNav from '#lib/ui/MainNav.svelte';
	import RewardCard from '#lib/ui/RewardCard.svelte';
	import StreakWeek from '#lib/ui/StreakWeek.svelte';
	import TopBar from '#lib/ui/TopBar.svelte';
	import { members, navigation } from './sample.ts';
</script>

{#snippet unlock()}<Button variant="spark" size="s" block>Débloquer pour 200</Button>{/snippet}

<div class="page">
	<TopBar {members} streak={12} points={235} />
	<StreakWeek count={12} done={[true, true, true, true, false, false, false]} today={4} />
	<section>
		<h2>Récompenses</h2>
		<RewardCard title="Soirée pizza" object="pizza" cost={200} balance={235} action={unlock} />
		<RewardCard title="Week-end surprise" object="suitcase" cost={600} balance={235} pinned action={unlock} />
	</section>
</div>

<MainNav items={navigation} current="rewards" />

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
