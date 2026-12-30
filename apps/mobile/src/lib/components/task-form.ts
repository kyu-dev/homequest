import type { Recurrence, TaskInput, TaskUpdateInput } from '@homequest/domain';

export function toRecurrence(type: string, interval: number, days: number[]): Recurrence {
	switch (type) {
		case 'every_n_days':
		case 'monthly':
			return { type, interval };
		case 'weekly_days':
			return { type, days: [...days].sort() };
		default:
			return { type: 'once' };
	}
}

export function readTaskForm(form: FormData): TaskInput {
	const field = (name: string) => String(form.get(name) ?? '');
	return {
		title: field('title'),
		room: field('room'),
		icon: field('icon'),
		points: Number(field('points')),
		recurrence: toRecurrence(
			field('recurrenceType'),
			Number(field('recurrenceInterval')),
			form.getAll('recurrenceDays').map(Number)
		),
		startOn: field('nextDueOn'),
		shared: form.get('shared') !== null
	};
}

export function readTaskUpdate(form: FormData): TaskUpdateInput {
	return { ...readTaskForm(form), seenDueOn: String(form.get('seenDueOn') ?? '') };
}
