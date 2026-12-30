import { afterEach, describe, expect, it, vi } from 'vitest';
import { dayIn, isValidTimezone, todayIn, zonedTimeToMs } from './timezone.ts';

afterEach(() => {
	vi.useRealTimers();
});

describe('the day in a timezone', () => {
	it('gives two different days at the same instant in two timezones', () => {
		const instant = new Date('2026-03-10T23:30:00Z');

		expect(dayIn('UTC', instant)).toBe('2026-03-10');
		expect(dayIn('Europe/Paris', instant)).toBe('2026-03-11');
		expect(dayIn('America/Los_Angeles', instant)).toBe('2026-03-10');
	});

	it('changes day exactly at local midnight', () => {
		expect(dayIn('Europe/Paris', new Date('2026-01-15T22:59:59.999Z'))).toBe('2026-01-15');
		expect(dayIn('Europe/Paris', new Date('2026-01-15T23:00:00.000Z'))).toBe('2026-01-16');
	});

	it('follows daylight saving time', () => {
		expect(dayIn('Europe/Paris', new Date('2026-07-15T21:59:59Z'))).toBe('2026-07-15');
		expect(dayIn('Europe/Paris', new Date('2026-07-15T22:00:00Z'))).toBe('2026-07-16');
	});

	it('covers the two sides of the date line', () => {
		const instant = new Date('2026-05-01T10:30:00Z');

		expect(dayIn('Pacific/Kiritimati', instant)).toBe('2026-05-02');
		expect(dayIn('Pacific/Pago_Pago', instant)).toBe('2026-04-30');
	});

	it('reads the current day from the clock when no instant is given', () => {
		vi.useFakeTimers({ now: new Date('2026-03-10T23:30:00Z') });

		expect(todayIn('Europe/Paris')).toBe('2026-03-11');
		expect(todayIn('UTC')).toBe('2026-03-10');
	});

	it('falls back to UTC when the timezone is unknown', () => {
		expect(dayIn('Mars/Olympus', new Date('2026-03-10T23:30:00Z'))).toBe('2026-03-10');
		expect(isValidTimezone('Mars/Olympus')).toBe(false);
	});
});

describe('isValidTimezone', () => {
	it('accepts a real timezone and rejects an invented one', () => {
		expect(isValidTimezone('Europe/Paris')).toBe(true);
		expect(isValidTimezone('Mars/Olympus')).toBe(false);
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

	it('uses the offset of that very hour on the days the clocks change', () => {
		expect(zonedTimeToMs('2026-10-25', '01:30', 'Europe/Paris')).toBe(Date.parse('2026-10-24T23:30:00Z'));
		expect(zonedTimeToMs('2026-03-08', '03:30', 'America/New_York')).toBe(Date.parse('2026-03-08T07:30:00Z'));
	});
});
