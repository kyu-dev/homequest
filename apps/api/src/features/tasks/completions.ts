import { and, desc, eq, exists, gt, gte, isNull, ne, notExists, or, sql } from 'drizzle-orm';
import { boostedPoints, canUndo, nextDueAfterCompletion, pickBoost, todayIn } from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { listActiveBoosts } from '../../lib/db/boosts.ts';
import { addPoints } from '../../lib/db/pot.ts';
import { households, taskCompletions, tasks, type Household, type Member } from '../../lib/db/schema.ts';
import { refreshStreak } from './streak.ts';
import { toRecurrence } from './task-card.ts';
import { requireTask } from './tasks.ts';

export const lastCompletionId = sql<string | null>`(
	select latest.id from ${taskCompletions} as latest
	where latest.task_id = ${tasks}.id
	order by latest.completed_at desc limit 1
)`;

type CompletionRequest = {
	taskId: string;
	seenCompletionId: string | null;
	seenDueOn?: string | undefined;
};

export async function completeTask(db: Db, household: Household, member: Member, request: CompletionRequest) {
	const { taskId, seenCompletionId, seenDueOn } = request;
	const task = await requireTask(db, household.id, taskId);
	const today = todayIn(household.timezone);
	const nextDueOn = nextDueAfterCompletion(toRecurrence(task), today);
	const now = Date.now();
	const boost = pickBoost(await listActiveBoosts(db, household.id, now), task.room, now);
	const points = boostedPoints(task.points, boost);
	const id = crypto.randomUUID();
	const recorded = exists(
		db.select({ id: taskCompletions.id }).from(taskCompletions).where(eq(taskCompletions.id, id))
	);

	const [inserted] = await db.batch([
		db
			.insert(taskCompletions)
			.select(
				db
					.select({
						id: sql<string>`${id}`.as('id'),
						householdId: tasks.householdId,
						taskId: sql<string>`${tasks.id}`.as('task_id'),
						memberId: sql<string>`${member.id}`.as('member_id'),
						pointsAwarded: sql<number>`${points}`.as('points_awarded'),
						shared: sql<boolean>`${tasks.shared}`.as('shared'),
						multiplier: sql<number>`${boost?.multiplier ?? 1}`.as('multiplier'),
						completedOn: sql<string>`${today}`.as('completed_on'),
						previousDueOn: sql<string>`${tasks.nextDueOn}`.as('previous_due_on'),
						completedAt: sql<Date>`${Date.now()}`.as('completed_at')
					})
					.from(tasks)
					.where(
						and(
							eq(tasks.id, task.id),
							eq(tasks.active, true),
							isNull(tasks.deletedAt),
							seenDueOn ? eq(tasks.nextDueOn, seenDueOn) : undefined,
							sql`${lastCompletionId} is ${seenCompletionId}`
						)
					)
			)
			.returning({ id: taskCompletions.id }),
		db
			.update(tasks)
			.set({ ...(nextDueOn ? { nextDueOn } : { active: false }), skippedFromOn: null, skippedAt: null })
			.where(and(eq(tasks.id, task.id), recorded)),
		addPoints(db, household.id, points, recorded)
	]);

	await refreshStreak(db, household.id);
	if (inserted.length > 0) return { completionId: id, title: task.title, points, credited: true };

	const latest = await findLatestCompletion(db, task.id);
	if (!latest || latest.id === seenCompletionId)
		throw new HTTPException(409, { message: 'Cette tâche n’est plus disponible.' });
	return { completionId: latest.id, title: task.title, points: latest.pointsAwarded, credited: false };
}

function findLatestCompletion(db: Db, taskId: string) {
	return db.query.taskCompletions.findFirst({
		where: eq(taskCompletions.taskId, taskId),
		orderBy: desc(taskCompletions.completedAt)
	});
}

export async function undoCompletion(db: Db, household: Household, completionId: string) {
	const completion = await db.query.taskCompletions.findFirst({
		where: and(eq(taskCompletions.id, completionId), eq(taskCompletions.householdId, household.id))
	});
	if (!completion) {
		await refreshStreak(db, household.id);
		throw new HTTPException(404, { message: 'Complétion introuvable.' });
	}
	if (!canUndo(completion.completedAt))
		throw new HTTPException(409, { message: 'Trop tard pour annuler cette complétion.' });

	const isLatest = exists(
		db
			.select({ id: tasks.id })
			.from(tasks)
			.where(and(eq(tasks.id, completion.taskId), sql`${lastCompletionId} is ${completion.id}`))
	);
	const potBalance = sql<number>`(select ${households.pointsBalance} from ${households} where ${households.id} = ${household.id})`;
	const enoughPoints = gte(potBalance, completion.pointsAwarded);
	const stillRecorded = db
		.select({ id: taskCompletions.id })
		.from(taskCompletions)
		.where(eq(taskCompletions.id, completion.id));
	const newerCompletion = db
		.select({ id: taskCompletions.id })
		.from(taskCompletions)
		.where(and(eq(taskCompletions.taskId, completion.taskId), gt(taskCompletions.completedAt, completion.completedAt)));
	const taskNotRestored = exists(
		db
			.select({ id: tasks.id })
			.from(tasks)
			.where(
				and(eq(tasks.id, completion.taskId), or(ne(tasks.nextDueOn, completion.previousDueOn), eq(tasks.active, false)))
			)
	);
	const removedByThisUndo = and(notExists(stillRecorded), notExists(newerCompletion), taskNotRestored);

	const [undone] = await db.batch([
		db
			.delete(taskCompletions)
			.where(and(eq(taskCompletions.id, completion.id), isLatest, enoughPoints))
			.returning({ id: taskCompletions.id }),
		addPoints(db, household.id, -completion.pointsAwarded, and(removedByThisUndo, enoughPoints)),
		db
			.update(tasks)
			.set({ nextDueOn: completion.previousDueOn, active: true, skippedFromOn: null, skippedAt: null })
			.where(and(eq(tasks.id, completion.taskId), removedByThisUndo))
	]);
	if (undone.length === 0) {
		const pot = await db.query.households.findFirst({ where: eq(households.id, household.id) });
		if (pot && pot.pointsBalance < completion.pointsAwarded)
			throw new HTTPException(409, { message: 'Ces points sont déjà dépensés.' });
		throw new HTTPException(409, { message: 'Seule la dernière complétion de cette tâche peut être annulée.' });
	}
	await refreshStreak(db, household.id);
}
