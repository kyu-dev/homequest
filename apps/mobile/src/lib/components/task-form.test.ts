import { describe, expect, it } from 'vitest';
import { readTaskForm, readTaskUpdate, toRecurrence } from './task-form.ts';

const formWith = (fields: Record<string, string>, days: number[] = []) => {
	const form = new FormData();
	for (const [name, value] of Object.entries(fields)) form.append(name, value);
	for (const day of days) form.append('recurrenceDays', String(day));
	return form;
};

const newTask = formWith({
	title: 'Laver la vaisselle',
	room: 'Cuisine',
	icon: 'broom',
	points: '10',
	recurrenceType: 'every_n_days',
	recurrenceInterval: '1',
	nextDueOn: '2026-02-01',
	shared: 'on'
});

describe('toRecurrence', () => {
	it('keeps the interval of an every-n-days rhythm', () => {
		expect(toRecurrence('every_n_days', 3, [])).toEqual({ type: 'every_n_days', interval: 3 });
	});

	it('keeps the interval of a monthly rhythm', () => {
		expect(toRecurrence('monthly', 2, [])).toEqual({ type: 'monthly', interval: 2 });
	});

	it('sorts the chosen weekdays', () => {
		expect(toRecurrence('weekly_days', 1, [5, 1, 3])).toEqual({ type: 'weekly_days', days: [1, 3, 5] });
	});

	it('does not reorder the days it is given', () => {
		const days = [3, 1];

		toRecurrence('weekly_days', 1, days);

		expect(days).toEqual([3, 1]);
	});

	it('reads an explicit one-off', () => {
		expect(toRecurrence('once', 1, [])).toEqual({ type: 'once' });
	});

	it('falls back to a one-off for an unknown rhythm', () => {
		expect(toRecurrence('nonsense', 2, [])).toEqual({ type: 'once' });
	});
});

describe('readTaskForm', () => {
	it('reads every field of a new task', () => {
		expect(readTaskForm(newTask)).toEqual({
			title: 'Laver la vaisselle',
			room: 'Cuisine',
			icon: 'broom',
			points: 10,
			recurrence: { type: 'every_n_days', interval: 1 },
			startOn: '2026-02-01',
			shared: true
		});
	});

	it('reads the points as a number, not text', () => {
		const form = formWith({ points: '25' });

		expect(readTaskForm(form).points).toBe(25);
	});

	it('marks the task shared when the switch is on', () => {
		expect(readTaskForm(newTask).shared).toBe(true);
	});

	it('leaves the task solo when the switch is off', () => {
		const form = formWith({ title: 'Sortir la poubelle' });

		expect(readTaskForm(form).shared).toBe(false);
	});

	it('reads the weekday rhythm from the checked days', () => {
		const form = formWith({ recurrenceType: 'weekly_days' }, [6, 0]);

		expect(readTaskForm(form).recurrence).toEqual({ type: 'weekly_days', days: [0, 6] });
	});
});

describe('readTaskUpdate', () => {
	it('adds the due date the member already saw', () => {
		const form = formWith({
			title: 'Laver la vaisselle',
			recurrenceType: 'once',
			nextDueOn: '2026-02-03',
			seenDueOn: '2026-02-01'
		});

		expect(readTaskUpdate(form)).toMatchObject({ startOn: '2026-02-03', seenDueOn: '2026-02-01' });
	});
});
