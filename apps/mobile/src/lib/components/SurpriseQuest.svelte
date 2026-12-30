<script lang="ts">
	import { formatTime, formatTimeLeft } from '@homequest/domain';
	import QuestCard from '#lib/ui/QuestCard.svelte';
	import type { Quest } from './today.ts';

	const TICK_MS = 15_000;

	let { quest, timezone, onend }: { quest: Quest; timezone: string; onend: () => void } = $props();

	let now = $state(Date.now());

	const endsAt = $derived(new Date(quest.endsAt));
	const msLeft = $derived(endsAt.getTime() - now);

	$effect(() => {
		const timer = setInterval(() => (now = Date.now()), TICK_MS);
		return () => clearInterval(timer);
	});

	$effect(() => {
		if (msLeft <= 0) onend();
	});
</script>

<QuestCard
	title={quest.title}
	object={quest.icon}
	goal="{quest.goal} avant {formatTime(endsAt, timezone)}"
	done={quest.doneCount}
	target={quest.targetCount}
	bonus={quest.bonusPoints}
	timeLeft={formatTimeLeft(msLeft)}
	won={quest.won}
/>
