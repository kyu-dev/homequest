import { addDays, addMonthsClamped, weekdayOf, WEEKDAY_SHORT_LABELS } from './dates';

export const recurrenceTypes = ['once', 'every_n_days', 'weekly_days', 'monthly'] as const;
export type RecurrenceType = (typeof recurrenceTypes)[number];

export type Recurrence =
	| { type: 'once' }
	| { type: 'every_n_days'; interval: number }
	| { type: 'weekly_days'; days: number[] }
	| { type: 'monthly'; interval: number };

export function parseWeekdays(json: string): number[] {
	try {
		const value: unknown = JSON.parse(json);
		if (!Array.isArray(value)) return [];
		return [...new Set(value.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6))].sort();
	} catch {
		return [];
	}
}

export function toRecurrence(task: {
	recurrenceType: string;
	recurrenceInterval: number;
	recurrenceDaysJson: string;
}): Recurrence {
	switch (task.recurrenceType) {
		case 'every_n_days':
			return { type: 'every_n_days', interval: Math.max(1, task.recurrenceInterval) };
		case 'weekly_days':
			return { type: 'weekly_days', days: parseWeekdays(task.recurrenceDaysJson) };
		case 'monthly':
			return { type: 'monthly', interval: Math.max(1, task.recurrenceInterval) };
		default:
			return { type: 'once' };
	}
}

function nextWeekday(after: string, days: number[], includeStart: boolean): string {
	if (days.length === 0) return addDays(after, 7);
	for (let offset = includeStart ? 0 : 1; offset <= 7; offset++) {
		const candidate = addDays(after, offset);
		if (days.includes(weekdayOf(candidate))) return candidate;
	}
	return addDays(after, 7);
}

export function firstDueOn(recurrence: Recurrence, startOn: string): string {
	return recurrence.type === 'weekly_days' ? nextWeekday(startOn, recurrence.days, true) : startOn;
}

export function nextDueAfterCompletion(recurrence: Recurrence, completedOn: string): string | null {
	switch (recurrence.type) {
		case 'once':
			return null;
		case 'every_n_days':
			return addDays(completedOn, recurrence.interval);
		case 'weekly_days':
			return nextWeekday(completedOn, recurrence.days, false);
		case 'monthly':
			return addMonthsClamped(completedOn, recurrence.interval);
	}
}

export function describeRecurrence(recurrence: Recurrence): string {
	switch (recurrence.type) {
		case 'once':
			return 'Une seule fois';
		case 'every_n_days':
			return recurrence.interval === 1 ? 'Tous les jours' : `Tous les ${recurrence.interval} jours`;
		case 'weekly_days':
			if (recurrence.days.length === 7) return 'Tous les jours';
			return `Chaque ${recurrence.days.map((day) => WEEKDAY_SHORT_LABELS[day].toLowerCase()).join(', ')}`;
		case 'monthly':
			return recurrence.interval === 1 ? 'Tous les mois' : `Tous les ${recurrence.interval} mois`;
	}
}
