import { asc, desc, eq } from 'drizzle-orm';
import { describeRecurrence, toRecurrence } from '#lib/recurrence.ts';
import { getDb } from '#lib/server/db/index.ts';
import { tasks } from '#lib/server/db/schema.ts';
import { requireMember } from '#lib/server/household.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { household } = requireMember(locals);
	const rows = await getDb()
		.select()
		.from(tasks)
		.where(eq(tasks.householdId, household.id))
		.orderBy(desc(tasks.active), asc(tasks.nextDueOn), asc(tasks.title));

	return {
		tasks: rows.map((task) => ({
			id: task.id,
			title: task.title,
			room: task.room,
			iconEmoji: task.iconEmoji,
			points: task.points,
			active: task.active,
			nextDueOn: task.nextDueOn,
			recurrenceLabel: describeRecurrence(toRecurrence(task))
		}))
	};
};
