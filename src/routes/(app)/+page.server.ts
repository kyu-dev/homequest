import { and, asc, desc, eq, lte } from 'drizzle-orm';
import { addDays } from '#lib/dates.ts';
import { describeRecurrence, toRecurrence } from '#lib/recurrence.ts';
import { getDb } from '#lib/server/db/index.ts';
import { members, rewards, taskCompletions, tasks } from '#lib/server/db/schema.ts';
import { handleForm, readId } from '#lib/server/forms.ts';
import { householdToday, requireMember } from '#lib/server/household.ts';
import { canUndo, completeTask, undoCompletion } from '#lib/server/tasks.ts';
import type { Actions, PageServerLoad } from './$types';

const SOON_DAYS = 7;

export const load: PageServerLoad = async ({ locals }) => {
	const { household } = requireMember(locals);
	const today = householdToday(household);
	const db = getDb();

	const [upcoming, doneToday, pinnedReward] = await Promise.all([
		db
			.select()
			.from(tasks)
			.where(and(eq(tasks.householdId, household.id), eq(tasks.active, true), lte(tasks.nextDueOn, addDays(today, SOON_DAYS))))
			.orderBy(asc(tasks.nextDueOn), asc(tasks.title)),
		db
			.select({
				id: taskCompletions.id,
				pointsAwarded: taskCompletions.pointsAwarded,
				completedAt: taskCompletions.completedAt,
				title: tasks.title,
				iconEmoji: tasks.iconEmoji,
				memberName: members.name,
				memberEmoji: members.avatarEmoji
			})
			.from(taskCompletions)
			.innerJoin(tasks, eq(tasks.id, taskCompletions.taskId))
			.leftJoin(members, eq(members.id, taskCompletions.memberId))
			.where(and(eq(taskCompletions.householdId, household.id), eq(taskCompletions.completedOn, today)))
			.orderBy(desc(taskCompletions.completedAt)),
		db.query.rewards.findFirst({ where: and(eq(rewards.householdId, household.id), eq(rewards.pinned, true)) })
	]);

	const toCard = (task: (typeof upcoming)[number]) => ({
		id: task.id,
		title: task.title,
		room: task.room,
		iconEmoji: task.iconEmoji,
		points: task.points,
		nextDueOn: task.nextDueOn,
		recurrenceLabel: describeRecurrence(toRecurrence(task))
	});

	return {
		overdue: upcoming.filter((task) => task.nextDueOn < today).map(toCard),
		dueToday: upcoming.filter((task) => task.nextDueOn === today).map(toCard),
		soon: upcoming.filter((task) => task.nextDueOn > today).map(toCard),
		pinnedReward: pinnedReward ?? null,
		doneToday: doneToday.map((completion) => ({ ...completion, undoable: canUndo(completion.completedAt) }))
	};
};

export const actions = {
	complete: async ({ request, locals }) =>
		handleForm(async () => {
			const { household, member } = requireMember(locals);
			const completed = await completeTask(household, member, readId(await request.formData(), 'taskId'));
			return { completed };
		}),

	undo: async ({ request, locals }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			await undoCompletion(household, readId(await request.formData(), 'completionId'));
			return { undone: true };
		})
} satisfies Actions;
