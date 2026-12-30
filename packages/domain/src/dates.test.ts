import { describe, expect, it } from 'vitest';
import {
	addDays,
	addMonthsClamped,
	daysBetween,
	formatDueLabel,
	formatUntil,
	isIsoDate,
	isValidTimezone,
	startOfWeek,
	todayIn,
	weekdayOf,
	zonedTimeToMs
} from './dates.ts';

describe('todayIn', () => {
	it('gives two different days at the same instant in two timezones', () => {
		const instant = new Date('2026-03-10T23:30:00Z');
		expect(todayIn('UTC', instant)).toBe('2026-03-10');
		expect(todayIn('Europe/Paris', instant)).toBe('2026-03-11');
		expect(todayIn('America/Los_Angeles', instant)).toBe('2026-03-10');
	});

	it('changes day exactly at local midnight', () => {
		expect(todayIn('Europe/Paris', new Date('2026-01-15T22:59:59.999Z'))).toBe('2026-01-15');
		expect(todayIn('Europe/Paris', new Date('2026-01-15T23:00:00.000Z'))).toBe('2026-01-16');
	});

	it('follows daylight saving time', () => {
		expect(todayIn('Europe/Paris', new Date('2026-07-15T21:59:59Z'))).toBe('2026-07-15');
		expect(todayIn('Europe/Paris', new Date('2026-07-15T22:00:00Z'))).toBe('2026-07-16');
	});

	it('covers the two sides of the date line', () => {
		const instant = new Date('2026-05-01T10:30:00Z');
		expect(todayIn('Pacific/Kiritimati', instant)).toBe('2026-05-02');
		expect(todayIn('Pacific/Pago_Pago', instant)).toBe('2026-04-30');
	});

	it('falls back to UTC when the timezone is unknown', () => {
		expect(todayIn('Mars/Olympus', new Date('2026-03-10T23:30:00Z'))).toBe('2026-03-10');
		expect(isValidTimezone('Mars/Olympus')).toBe(false);
	});
});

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

describe('formatDueLabel', () => {
	it('names the days around today', () => {
		const label = (date: string) => formatDueLabel(date, '2026-03-10');
		expect(label('2026-03-07')).toBe('En retard de 3 jours');
		expect(label('2026-03-09')).toBe('Prévue hier');
		expect(label('2026-03-10')).toBe('Aujourd’hui');
		expect(label('2026-03-11')).toBe('Demain');
		expect(label('2026-03-16')).toBe('Dans 6 jours');
		expect(label('2026-03-17')).toBe('17 mars');
	});
});

describe('zonedTimeToMs', () => {
	it('reads the wall clock of the household, winter and summer', () => {
		expect(new Date(zonedTimeToMs('2026-03-10', '18:00', 'Europe/Paris')).toISOString()).toBe(
			'2026-03-10T17:00:00.000Z'
		);
		expect(new Date(zonedTimeToMs('2026-07-01', '18:00', 'Europe/Paris')).toISOString()).toBe(
			'2026-07-01T16:00:00.000Z'
		);
	});

	it('follows the day boundary of the timezone', () => {
		expect(new Date(zonedTimeToMs('2026-03-10', '00:30', 'Europe/Paris')).toISOString()).toBe(
			'2026-03-09T23:30:00.000Z'
		);
		expect(new Date(zonedTimeToMs('2026-03-10', '20:00', 'America/Montreal')).toISOString()).toBe(
			'2026-03-11T00:00:00.000Z'
		);
	});

	it('is right on the day the clocks change', () => {
		expect(new Date(zonedTimeToMs('2026-03-29', '18:00', 'Europe/Paris')).toISOString()).toBe(
			'2026-03-29T16:00:00.000Z'
		);
		expect(new Date(zonedTimeToMs('2026-10-25', '18:00', 'Europe/Paris')).toISOString()).toBe(
			'2026-10-25T17:00:00.000Z'
		);
	});

	it('is the identity in UTC', () => {
		expect(new Date(zonedTimeToMs('2026-03-10', '18:00', 'UTC')).toISOString()).toBe('2026-03-10T18:00:00.000Z');
	});
});

describe('formatUntil', () => {
	const paris = 'Europe/Paris';
	const today = '2026-03-10';

	it('gives only the time when the end is today', () => {
		expect(formatUntil(new Date('2026-03-10T17:00:00Z'), today, paris)).toMatch(/^18[:\sh]00$/);
	});

	it('names tomorrow', () => {
		expect(formatUntil(new Date('2026-03-11T17:00:00Z'), today, paris)).toMatch(/^demain, 18/);
	});

	it('gives the weekday and date further away, in the household time zone', () => {
		const label = formatUntil(new Date('2026-03-13T17:00:00Z'), today, paris);
		expect(label).toMatch(/^ven\.? 13 mars/);
		expect(label).toMatch(/18/);
	});

	it('counts the day in the household time zone, not in UTC', () => {
		expect(formatUntil(new Date('2026-03-10T23:30:00Z'), today, paris)).toMatch(/^demain, 00/);
	});
});
