import { describe, expect, it } from 'vitest';
import { drawQuestSlots, endOfWeek, postponeQuestSlot, type QuestPace } from './quest-schedule.ts';
import { startOfWeek, weekdayOf } from './calendar.ts';
import { formatTime } from './labels.ts';
import { seededRandom } from './random.fixture.ts';

const PARIS = 'Europe/Paris';
const MONDAY = '2026-03-09';
const SUNDAY = '2026-03-15';
const SEEDS = Array.from({ length: 200 }, (_, seed) => seed);

const drawWeek = (pace: QuestPace, seed: number, from = MONDAY, timezone = PARIS) =>
	drawQuestSlots({ pace, from, timezone, random: seededRandom(seed) });

describe('the quests of a week', () => {
	it.each([
		['off', 0],
		['calm', 2],
		['normal', 4],
		['full', 7]
	] as const)('draws as many quests as the %s pace asks for', (pace, count) => {
		for (const seed of SEEDS) expect(drawWeek(pace, seed)).toHaveLength(count);
	});

	it('never puts two quests on the same day and keeps them in the week', () => {
		for (const seed of SEEDS) {
			const days = drawWeek('normal', seed).map(({ day }) => day);

			expect(new Set(days).size).toBe(days.length);
			for (const day of days) expect(startOfWeek(day)).toBe(MONDAY);
		}
	});

	it('spreads a calm week over its two halves', () => {
		for (const seed of SEEDS) {
			const [first, second] = drawWeek('calm', seed).map(({ day }) => day);

			expect(first! <= '2026-03-11').toBe(true);
			expect(second! >= '2026-03-12').toBe(true);
		}
	});

	it('changes days from one draw to the next', () => {
		const draws = new Set(
			SEEDS.map((seed) =>
				drawWeek('calm', seed)
					.map(({ day }) => day)
					.join()
			)
		);

		expect(draws.size).toBeGreaterThan(5);
	});

	it.each([
		['the week starts', MONDAY, 4],
		['four days are left', '2026-03-12', 2],
		['only Sunday is left', SUNDAY, 1]
	])('keeps the same pace when %s', (_, from, count) => {
		const days = drawWeek('normal', 1, from).map(({ day }) => day);

		expect(days).toHaveLength(count);
		for (const day of days) expect(day >= from && day <= SUNDAY).toBe(true);
	});
});

describe('the time of a quest', () => {
	it('starts after work on weekdays and during the day at the weekend', () => {
		for (const seed of SEEDS)
			for (const { day, startsAt } of drawWeek('full', seed)) {
				const time = formatTime(new Date(startsAt), PARIS);
				const [earliest, latest] = [0, 6].includes(weekdayOf(day)) ? ['10:00', '18:00'] : ['17:30', '20:00'];

				expect(time >= earliest! && time <= latest!, `${day} ${time}`).toBe(true);
			}
	});

	it('starts on a quarter of an hour, when the server wakes up', () => {
		for (const { startsAt } of drawWeek('full', 3)) expect(startsAt % (15 * 60_000)).toBe(0);
	});

	it('reaches both ends of the evening', () => {
		const slot = (value: number) =>
			drawQuestSlots({ pace: 'full', from: MONDAY, timezone: PARIS, random: () => value })[0]!;

		expect(formatTime(new Date(slot(0).startsAt), PARIS)).toBe('17:30');
		expect(formatTime(new Date(slot(0.999).startsAt), PARIS)).toBe('20:00');
	});

	it('must end by half past nine in the household time zone, on both sides of a clock change', () => {
		for (const timezone of [PARIS, 'America/Montreal', 'Asia/Kolkata'])
			for (const { endsBy } of drawWeek('full', 1, '2026-03-23', timezone))
				expect(formatTime(new Date(endsBy), timezone)).toBe('21:30');
	});
});

describe('postponing a quest', () => {
	const postpone = (today: string, takenDays: string[] = [], slotDay = today, seed = 1) =>
		postponeQuestSlot({ slotDay, today, takenDays, timezone: PARIS, random: seededRandom(seed) });

	it('moves to a later day of the week that has no quest yet', () => {
		for (const seed of SEEDS) {
			const slot = postpone('2026-03-11', ['2026-03-11', '2026-03-13', '2026-03-15'], '2026-03-11', seed);

			expect(['2026-03-12', '2026-03-14']).toContain(slot?.day);
		}
	});

	it('gives up when no free day is left', () => {
		expect(postpone('2026-03-13', ['2026-03-13', '2026-03-14', '2026-03-15'])).toBeNull();
		expect(postpone(SUNDAY)).toBeNull();
	});

	it('never moves into the past nor into the next week when the server woke up late', () => {
		expect(postpone('2026-03-14', [], '2026-03-10')?.day).toBe(SUNDAY);
		expect(postpone('2026-03-16', [], '2026-03-10')).toBeNull();
	});
});

describe('endOfWeek', () => {
	it('is the Sunday, even seen from Sunday', () => {
		expect(endOfWeek(MONDAY)).toBe(SUNDAY);
		expect(endOfWeek(SUNDAY)).toBe(SUNDAY);
	});
});
