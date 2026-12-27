<script lang="ts">
	import type { MascotName } from '#lib/brand/mascots/types.ts';
	import TopBar from '#lib/ui/TopBar.svelte';

	type HouseholdMember = { id: string; name: string; mascot: MascotName };

	let {
		data
	}: { data: { member: HouseholdMember; members: HouseholdMember[]; household: { streak: number; pointsBalance: number } } } = $props();

	const avatars = $derived(
		[data.member, ...data.members.filter((member) => member.id !== data.member.id)]
			.slice(0, 4)
			.map((member) => ({ name: member.name, avatar: member.mascot }))
	);
</script>

<TopBar members={avatars} streak={data.household.streak} points={data.household.pointsBalance} href="/members" />
