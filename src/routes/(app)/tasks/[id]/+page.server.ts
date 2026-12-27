import { redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { parseWeekdays } from '#lib/recurrence.ts';
import { getDb } from '#lib/server/db/index.ts';
import { tasks } from '#lib/server/db/schema.ts';
import { FormError, handleForm } from '#lib/server/forms.ts';
import { assertFound, householdToday, requireMember } from '#lib/server/household.ts';
import { findTask, readTaskForm } from '#lib/server/tasks.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const { household } = requireMember(locals);
	const task = assertFound(await findTask(household.id, params.id));
	return {
		task: {
			id: task.id,
			title: task.title,
			room: task.room,
			iconEmoji: task.iconEmoji,
			points: task.points,
			recurrenceType: task.recurrenceType,
			recurrenceInterval: task.recurrenceInterval,
			recurrenceDays: parseWeekdays(task.recurrenceDaysJson),
			nextDueOn: task.nextDueOn,
			active: task.active
		}
	};
};

async function requireTask(locals: App.Locals, taskId: string) {
	const { household } = requireMember(locals);
	const task = await findTask(household.id, taskId);
	if (!task) throw new FormError('Tâche introuvable.');
	return { household, task };
}

export const actions = {
	update: async ({ request, locals, params }) =>
		handleForm(async () => {
			const { household, task } = await requireTask(locals, params.id);
			const values = readTaskForm(await request.formData(), householdToday(household));
			await getDb().update(tasks).set(values).where(eq(tasks.id, task.id));
			redirect(303, '/tasks');
		}),

	toggleActive: async ({ locals, params }) =>
		handleForm(async () => {
			const { household, task } = await requireTask(locals, params.id);
			const today = householdToday(household);
			await getDb()
				.update(tasks)
				.set(task.active ? { active: false } : { active: true, nextDueOn: task.nextDueOn < today ? today : task.nextDueOn })
				.where(eq(tasks.id, task.id));
			return { success: task.active ? 'Tâche archivée.' : 'Tâche réactivée !' };
		}),

	delete: async ({ locals, params }) =>
		handleForm(async () => {
			const { task } = await requireTask(locals, params.id);
			await getDb().delete(tasks).where(eq(tasks.id, task.id));
			redirect(303, '/tasks');
		})
} satisfies Actions;
