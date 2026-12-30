import { addDays, daysBetween, startOfWeek, weekdayOf } from './calendar.ts';
import { pickOne, randomIndex, type Random } from './random.ts';
import { zonedTimeToMs } from './timezone.ts';

export const questPaces = ['off', 'calm', 'normal', 'full'] as const;
export type QuestPace = (typeof questPaces)[number];

export const DEFAULT_QUEST_PACE: QuestPace = 'normal';

export const QUESTS_PER_WEEK: Record<QuestPace, number> = { off: 0, calm: 2, normal: 4, full: 7 };

export type QuestSlot = { day: string; startsAt: number; endsBy: number };

const STEP_MINUTES = 15;
const WEEKDAY_STARTS = { first: 17 * 60 + 30, last: 20 * 60 };
const WEEKEND_STARTS = { first: 10 * 60, last: 18 * 60 };
const LATEST_END = '21:30';

function clockTime(minutes: number): string {
	const twoDigits = (value: number) => String(value).padStart(2, '0');
	return `${twoDigits(Math.floor(minutes / 60))}:${twoDigits(minutes % 60)}`;
}

function isWeekend(day: string): boolean {
	return [0, 6].includes(weekdayOf(day));
}

function drawSlot(day: string, timezone: string, random: Random): QuestSlot {
	const { first, last } = isWeekend(day) ? WEEKEND_STARTS : WEEKDAY_STARTS;
	const startCount = (last - first) / STEP_MINUTES + 1;
	const start = first + STEP_MINUTES * randomIndex(startCount, random);
	return {
		day,
		startsAt: zonedTimeToMs(day, clockTime(start), timezone),
		endsBy: zonedTimeToMs(day, LATEST_END, timezone)
	};
}

export function endOfWeek(day: string): string {
	return addDays(startOfWeek(day), 6);
}

function daysThrough(from: string, to: string): string[] {
	return Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, index) => addDays(from, index));
}

export function drawQuestSlots({
	pace,
	from,
	timezone,
	random
}: {
	pace: QuestPace;
	from: string;
	timezone: string;
	random: Random;
}): QuestSlot[] {
	const days = daysThrough(from, endOfWeek(from));
	const questCount = Math.round((QUESTS_PER_WEEK[pace] * days.length) / 7);
	return Array.from({ length: questCount }, (_, index) => {
		const stretch = days.slice(
			Math.floor((index * days.length) / questCount),
			Math.floor(((index + 1) * days.length) / questCount)
		);
		return drawSlot(pickOne(stretch, random), timezone, random);
	});
}

export function postponeQuestSlot({
	slotDay,
	today,
	takenDays,
	timezone,
	random
}: {
	slotDay: string;
	today: string;
	takenDays: string[];
	timezone: string;
	random: Random;
}): QuestSlot | null {
	const freeDays = daysThrough(addDays(today, 1), endOfWeek(slotDay)).filter((day) => !takenDays.includes(day));
	return freeDays.length > 0 ? drawSlot(pickOne(freeDays, random), timezone, random) : null;
}
