import { describe, expect, it } from 'vitest';
import { todayIn } from './timezone.ts';
import { computeStreak, effectiveStreak } from './streak.ts';

describe('computeStreak with skipped days', () => {
	it('lets a skipped day pass without adding to the streak nor cutting it', () => {
		expect(computeStreak(['2026-03-10', '2026-03-12'], ['2026-03-11'])).toEqual({ count: 2, lastDay: '2026-03-12' });
	});

	it('keeps the streak of the days before a trailing skipped day, and moves the last day', () => {
		expect(computeStreak(['2026-03-09', '2026-03-10'], ['2026-03-11'])).toEqual({ count: 2, lastDay: '2026-03-11' });
	});

	it('does not count a day that was both skipped and done twice', () => {
		expect(computeStreak(['2026-03-10'], ['2026-03-10'])).toEqual({ count: 1, lastDay: '2026-03-10' });
	});

	it('is still cut by a day with neither a completion nor a skip', () => {
		expect(computeStreak(['2026-03-08', '2026-03-10'], ['2026-03-11'])).toEqual({ count: 1, lastDay: '2026-03-11' });
	});

	it('is 0 with only skipped days', () => {
		expect(computeStreak([], ['2026-03-10'])).toEqual({ count: 0, lastDay: '2026-03-10' });
	});

	it('is shown as alive the day after a skipped day, and dead two days after', () => {
		const streak = computeStreak(['2026-03-09'], ['2026-03-10']);
		expect(effectiveStreak(streak, '2026-03-11')).toBe(1);
		expect(effectiveStreak(streak, '2026-03-12')).toBe(0);
	});
});

describe('computeStreak', () => {
	it('is empty without activity', () => {
		expect(computeStreak([])).toEqual({ count: 0, lastDay: null });
	});

	it('counts consecutive days across a month change', () => {
		expect(computeStreak(['2026-03-01', '2026-02-28', '2026-02-27'])).toEqual({ count: 3, lastDay: '2026-03-01' });
	});

	it('stops at the first missed day', () => {
		expect(computeStreak(['2026-03-10', '2026-03-09', '2026-03-07', '2026-03-06'])).toEqual({
			count: 2,
			lastDay: '2026-03-10'
		});
	});

	it('counts a day once, whatever the order', () => {
		expect(computeStreak(['2026-03-09', '2026-03-10', '2026-03-10', '2026-03-09'])).toEqual({
			count: 2,
			lastDay: '2026-03-10'
		});
	});

	it('goes beyond a year', () => {
		const days = Array.from({ length: 500 }, (_, index) => todayIn('UTC', new Date(Date.UTC(2026, 0, 1 + index))));
		expect(computeStreak(days).count).toBe(500);
	});
});

describe('effectiveStreak', () => {
	const streak = { count: 5, lastDay: '2026-03-10' };

	it('holds on the day itself and all through the next day', () => {
		expect(effectiveStreak(streak, '2026-03-10')).toBe(5);
		expect(effectiveStreak(streak, '2026-03-11')).toBe(5);
	});

	it('falls to zero once a full day is missed', () => {
		expect(effectiveStreak(streak, '2026-03-12')).toBe(0);
	});

	it('breaks at midnight in the timezone of the household', () => {
		const instant = new Date('2026-03-11T23:30:00Z');
		expect(effectiveStreak(streak, todayIn('UTC', instant))).toBe(5);
		expect(effectiveStreak(streak, todayIn('Europe/Paris', instant))).toBe(0);
	});

	it('is zero for a household that never started', () => {
		expect(effectiveStreak({ count: 0, lastDay: null }, '2026-03-10')).toBe(0);
	});
});
