import { describe, expect, it } from 'vitest';
import { formatDayLabel, formatDueLabel, formatTime, formatTimeLeft } from './labels.ts';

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

describe('formatTimeLeft', () => {
	const MINUTE_MS = 60_000;

	it('counts minutes, then hours and minutes', () => {
		expect(formatTimeLeft(45 * MINUTE_MS)).toBe('45 min');
		expect(formatTimeLeft(60 * MINUTE_MS)).toBe('1 h');
		expect(formatTimeLeft(65 * MINUTE_MS)).toBe('1 h 05');
		expect(formatTimeLeft(160 * MINUTE_MS)).toBe('2 h 40');
	});

	it('rounds a started minute up, and stops at zero', () => {
		expect(formatTimeLeft(1)).toBe('1 min');
		expect(formatTimeLeft(59 * MINUTE_MS + 1)).toBe('1 h');
		expect(formatTimeLeft(0)).toBe('0 min');
		expect(formatTimeLeft(-5 * MINUTE_MS)).toBe('0 min');
	});
});
