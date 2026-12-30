import { describeRecurrence, firstDueOn, isRecurring, type Recurrence, type TaskInput } from '@homequest/domain';
import type { Task } from '../../lib/db/schema.ts';

function parseWeekdays(json: string): number[] {
	const days: unknown = JSON.parse(json);
	return Array.isArray(days) ? days.filter((day): day is number => Number.isInteger(day)) : [];
}

export function toRecurrence({
	recurrenceType: type,
	recurrenceInterval: interval,
	recurrenceDaysJson
}: Task): Recurrence {
	switch (type) {
		case 'once':
			return { type };
		case 'weekly_days':
			return { type, days: parseWeekdays(recurrenceDaysJson) };
		case 'every_n_days':
		case 'monthly':
			return { type, interval };
	}
}

export function toColumns({
	recurrence,
	startOn,
	...task
}: Omit<TaskInput, 'shared'> & { shared?: boolean | undefined }) {
	return {
		...task,
		recurrenceType: recurrence.type,
		recurrenceInterval: 'interval' in recurrence ? recurrence.interval : 1,
		recurrenceDaysJson: JSON.stringify('days' in recurrence ? recurrence.days : []),
		nextDueOn: firstDueOn(recurrence, startOn)
	};
}

export function toCard(task: Task) {
	const { id, title, room, icon, points, nextDueOn, active, shared } = task;
	const recurrence = toRecurrence(task);
	return {
		id,
		title,
		room,
		icon,
		points,
		nextDueOn,
		active,
		shared,
		recurring: isRecurring(recurrence),
		recurrenceLabel: describeRecurrence(recurrence)
	};
}
