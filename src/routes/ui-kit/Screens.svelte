<script lang="ts">
	import type { RosterEntry } from '#lib/brand/roster.ts';
	import CreateScreen from './screens/CreateScreen.svelte';
	import Phone from './screens/Phone.svelte';
	import RewardsScreen from './screens/RewardsScreen.svelte';
	import TodayScreen from './screens/TodayScreen.svelte';
	import UnlockScreen from './screens/UnlockScreen.svelte';
	import WelcomeScreen from './screens/WelcomeScreen.svelte';

	let { mascot }: { mascot: RosterEntry } = $props();
</script>

<div class="reel" role="region" aria-label="Écrans de l’application">
	<Phone caption="Premier lancement" scenic><WelcomeScreen {mascot} /></Phone>
	<Phone caption="Aujourd’hui, à essayer : coche une tâche" scenic><TodayScreen {mascot} /></Phone>
	<Phone caption="Créer une tâche"><CreateScreen /></Phone>
	<Phone caption="Série, récompenses et quêtes"><RewardsScreen /></Phone>
	<Phone caption="Récompense débloquée" scenic><UnlockScreen {mascot} /></Phone>
</div>

<style>
	.reel {
		display: flex;
		gap: 36px;
		margin: 0 calc(50% - 50vw);
		padding: 8px max(var(--gutter), calc(50vw - 640px)) 36px;
		overflow-x: auto;
		scroll-snap-type: x proximity;
		scroll-padding: 0 var(--gutter);
	}

	.reel > :global(*) {
		flex-shrink: 0;
		scroll-snap-align: center;
	}
</style>
