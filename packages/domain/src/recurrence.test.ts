import { describe, expect, it } from 'vitest';
import { canSkip, describeRecurrence, firstDueOn, isRecurring, nextDueAfterCompletion } from './recurrence.ts';

const TUESDAY = '2026-03-10';

describe('nextDueAfterCompletion', () => {
	it('ends a one-off task', () => {
		expect(nextDueAfterCompletion({ type: 'once' }, TUESDAY)).toBeNull();
	});

	it('counts from the completion day, not from the missed due date', () => {
		expect(nextDueAfterCompletion({ type: 'every_n_days', interval: 3 }, TUESDAY)).toBe('2026-03-13');
		expect(nextDueAfterCompletion({ type: 'every_n_days', interval: 1 }, '2026-12-31')).toBe('2027-01-01');
	});

	it('picks the next configured weekday, never the same day', () => {
		expect(nextDueAfterCompletion({ type: 'weekly_days', days: [2, 5] }, TUESDAY)).toBe('2026-03-13');
		expect(nextDueAfterCompletion({ type: 'weekly_days', days: [2] }, TUESDAY)).toBe('2026-03-17');
		expect(nextDueAfterCompletion({ type: 'weekly_days', days: [0] }, '2026-03-14')).toBe('2026-03-15');
	});

	it('waits a week when no weekday is stored', () => {
		expect(nextDueAfterCompletion({ type: 'weekly_days', days: [] }, TUESDAY)).toBe('2026-03-17');
	});

	it('keeps the day of the month, clamped to short months', () => {
		expect(nextDueAfterCompletion({ type: 'monthly', interval: 1 }, '2026-01-31')).toBe('2026-02-28');
		expect(nextDueAfterCompletion({ type: 'monthly', interval: 2 }, '2026-01-15')).toBe('2026-03-15');
	});
});

describe('firstDueOn', () => {
	it('keeps the chosen day when it is a configured weekday', () => {
		expect(firstDueOn({ type: 'weekly_days', days: [2] }, TUESDAY)).toBe(TUESDAY);
	});

	it('moves to the first configured weekday otherwise', () => {
		expect(firstDueOn({ type: 'weekly_days', days: [1] }, TUESDAY)).toBe('2026-03-16');
	});

	it('starts other recurrences on the chosen day', () => {
		expect(firstDueOn({ type: 'monthly', interval: 1 }, TUESDAY)).toBe(TUESDAY);
	});
});

describe('describeRecurrence', () => {
	it('reads like a sentence', () => {
		expect(describeRecurrence({ type: 'once' })).toBe('Une seule fois');
		expect(describeRecurrence({ type: 'every_n_days', interval: 1 })).toBe('Tous les jours');
		expect(describeRecurrence({ type: 'every_n_days', interval: 4 })).toBe('Tous les 4 jours');
		expect(describeRecurrence({ type: 'weekly_days', days: [1, 4] })).toBe('Chaque lun, jeu');
		expect(describeRecurrence({ type: 'weekly_days', days: [0, 1, 2, 3, 4, 5, 6] })).toBe('Tous les jours');
		expect(describeRecurrence({ type: 'monthly', interval: 1 })).toBe('Tous les mois');
		expect(describeRecurrence({ type: 'monthly', interval: 3 })).toBe('Tous les 3 mois');
	});

	it('ignores a weekday number outside the week', () => {
		expect(describeRecurrence({ type: 'weekly_days', days: [2, 9] })).toBe('Chaque mar');
	});
});

describe('isRecurring', () => {
	it('is false only for a one-off task', () => {
		expect(isRecurring({ type: 'once' })).toBe(false);
		expect(isRecurring({ type: 'monthly', interval: 1 })).toBe(true);
	});
});

describe('canSkip', () => {
	it('skips the current occurrence, due today or late', () => {
		expect(canSkip({ recurring: true, nextDueOn: TUESDAY }, TUESDAY)).toBe(true);
		expect(canSkip({ recurring: true, nextDueOn: '2026-03-01' }, TUESDAY)).toBe(true);
	});

	it('refuses an occurrence that is not due yet', () => {
		expect(canSkip({ recurring: true, nextDueOn: '2026-03-11' }, TUESDAY)).toBe(false);
	});

	it('refuses a one-off task, which has no next occurrence', () => {
		expect(canSkip({ recurring: false, nextDueOn: TUESDAY }, TUESDAY)).toBe(false);
	});
});
