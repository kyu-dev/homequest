import { addDays } from './calendar.ts';

export type Streak = { count: number; lastDay: string | null };

export function computeStreak(activeDays: string[], skippedDays: string[] = []): Streak {
	const active = new Set(activeDays);
	const days = [...new Set([...activeDays, ...skippedDays])].sort().reverse();
	const lastDay = days[0] ?? null;
	let count = 0;
	let expected = lastDay;
	for (const day of days) {
		if (day !== expected) break;
		if (active.has(day)) count++;
		expected = addDays(day, -1);
	}
	return { count, lastDay };
}

export function effectiveStreak({ count, lastDay }: Streak, today: string): number {
	return lastDay && lastDay >= addDays(today, -1) ? count : 0;
}
