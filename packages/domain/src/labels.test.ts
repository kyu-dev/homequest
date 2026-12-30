import { describe, expect, it } from 'vitest';
import { formatDayLabel, formatDueLabel, formatTime, formatUntil } from './labels.ts';

describe('formatDayLabel', () => {
	it('names today, yesterday and tomorrow', () => {
		const label = (date: string) => formatDayLabel(date, '2026-03-10');

		expect(label('2026-03-10')).toBe('Aujourd’hui');
		expect(label('2026-03-09')).toBe('Hier');
		expect(label('2026-03-11')).toBe('Demain');
	});

	it('spells out a further day in French', () => {
		expect(formatDayLabel('2026-03-15', '2026-03-10')).toBe('dimanche 15 mars');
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

describe('formatTime', () => {
	it('reads the hour in the household time zone', () => {
		expect(formatTime(new Date('2026-03-10T17:00:00Z'), 'Europe/Paris')).toMatch(/^18[:\sh]00$/);
		expect(formatTime(new Date('2026-03-10T17:00:00Z'), 'UTC')).toMatch(/^17[:\sh]00$/);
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
