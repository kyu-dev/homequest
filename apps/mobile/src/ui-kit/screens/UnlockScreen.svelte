<script lang="ts">
	import type { RosterEntry } from '#lib/brand/roster.ts';
	import Button from '#lib/ui/Button.svelte';
	import Celebration from '#lib/ui/Celebration.svelte';

	let { mascot }: { mascot: RosterEntry } = $props();
</script>

<Celebration
	mascot={mascot.name}
	object="pizza"
	title="Soirée pizza débloquée"
	text={mascot.lines.love}
	note="200 dépensés, reste 35"
>
	<Button block size="l" variant="spark">On en profite</Button>
</Celebration>
