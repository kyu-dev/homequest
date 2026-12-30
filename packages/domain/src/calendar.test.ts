import { describe, expect, it } from 'vitest';
import { addDays, addMonthsClamped, daysBetween, isIsoDate, startOfWeek, weekdayOf } from './calendar.ts';

describe('calendar arithmetic', () => {
	it('crosses months, years and leap days', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
	});

	it('is not shifted by the days when clocks change', () => {
		expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
		expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
		expect(daysBetween('2026-10-26', '2026-10-24')).toBe(-2);
	});

	it('clamps a month to its last day', () => {
		expect(addMonthsClamped('2026-01-31', 1)).toBe('2026-02-28');
		expect(addMonthsClamped('2028-01-31', 1)).toBe('2028-02-29');
		expect(addMonthsClamped('2026-11-30', 3)).toBe('2027-02-28');
		expect(addMonthsClamped('2026-12-15', 1)).toBe('2027-01-15');
	});

	it('starts weeks on Monday, Sunday included', () => {
		expect(weekdayOf('2026-03-15')).toBe(0);
		expect(startOfWeek('2026-03-15')).toBe('2026-03-09');
		expect(startOfWeek('2026-03-09')).toBe('2026-03-09');
	});

	it('accepts only real calendar days', () => {
		expect(isIsoDate('2028-02-29')).toBe(true);
		expect(isIsoDate('2026-02-30')).toBe(false);
		expect(isIsoDate('2026-2-3')).toBe(false);
		expect(isIsoDate('')).toBe(false);
	});
});
