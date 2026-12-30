import { and, desc, eq, exists, gte, isNull, sql } from 'drizzle-orm';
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
	order by latest.completed_at desc, latest.rowid desc limit 1
)`;

type CompletionRequest = {
	taskId: string;
	seenCompletionId: string | null;
	seenDueOn?: string | undefined;
};

type TaskCompletion = typeof taskCompletions.$inferSelect;

export async function completeTask(db: Db, household: Household, member: Member, request: CompletionRequest) {
	const { taskId, seenCompletionId, seenDueOn } = request;
	const task = await requireTask(db, household.id, taskId);
	const today = todayIn(household.timezone);
	const now = Date.now();
	const boost = pickBoost(await listActiveBoosts(db, household.id, now), task.room, now);
	const points = boostedPoints(task.points, boost);
	const nextDueOn = nextDueAfterCompletion(toRecurrence(task), today);
	const completionId = crypto.randomUUID();
	const recorded = exists(
		db.select({ id: taskCompletions.id }).from(taskCompletions).where(eq(taskCompletions.id, completionId))
	);

	const [inserted] = await db.batch([
		insertCompletion(db, {
			taskId: task.id,
			memberId: member.id,
			completionId,
			points,
			multiplier: boost?.multiplier ?? 1,
			today,
			now,
			seenCompletionId,
			seenDueOn
		}),
		db
			.update(tasks)
			.set({ ...(nextDueOn ? { nextDueOn } : { active: false }), skippedFromOn: null, skippedAt: null })
			.where(and(eq(tasks.id, task.id), recorded)),
		addPoints(db, household.id, points, recorded)
	]);

	await refreshStreak(db, household.id);
	if (inserted.length > 0) return { completionId, title: task.title, points, credited: true };

	const latest = await findLatestCompletion(db, task.id);
	if (!latest || latest.id === seenCompletionId)
		throw new HTTPException(409, { message: 'Cette tâche n’est plus disponible.' });
	return { completionId: latest.id, title: task.title, points: latest.pointsAwarded, credited: false };
}

function insertCompletion(
	db: Db,
	source: {
		taskId: string;
		memberId: string;
		completionId: string;
		points: number;
		multiplier: number;
		today: string;
		now: number;
		seenCompletionId: string | null;
		seenDueOn?: string | undefined;
	}
) {
	const { taskId, memberId, completionId, points, multiplier, today, now, seenCompletionId, seenDueOn } = source;
	return db
		.insert(taskCompletions)
		.select(
			db
				.select({
					id: sql<string>`${completionId}`.as('id'),
					householdId: tasks.householdId,
					taskId: sql<string>`${tasks.id}`.as('task_id'),
					memberId: sql<string>`${memberId}`.as('member_id'),
					pointsAwarded: sql<number>`${points}`.as('points_awarded'),
					shared: sql<boolean>`${tasks.shared}`.as('shared'),
					multiplier: sql<number>`${multiplier}`.as('multiplier'),
					completedOn: sql<string>`${today}`.as('completed_on'),
					previousDueOn: sql<string>`${tasks.nextDueOn}`.as('previous_due_on'),
					completedAt: sql<Date>`${now}`.as('completed_at')
				})
				.from(tasks)
				.where(
					and(
						eq(tasks.id, taskId),
						eq(tasks.active, true),
						isNull(tasks.deletedAt),
						seenDueOn ? eq(tasks.nextDueOn, seenDueOn) : undefined,
						sql`${lastCompletionId} is ${seenCompletionId}`
					)
				)
		)
		.returning({ id: taskCompletions.id });
}

function findLatestCompletion(db: Db, taskId: string) {
	return db.query.taskCompletions.findFirst({
		where: eq(taskCompletions.taskId, taskId),
		orderBy: [desc(taskCompletions.completedAt), sql`rowid desc`]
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

	const removed = await removeCompletion(db, household, completion);
	if (!removed) {
		const pot = await db.query.households.findFirst({ where: eq(households.id, household.id) });
		if (pot && pot.pointsBalance < completion.pointsAwarded)
			throw new HTTPException(409, { message: 'Ces points sont déjà dépensés.' });
		throw new HTTPException(409, { message: 'Seule la dernière complétion de cette tâche peut être annulée.' });
	}
	await refreshStreak(db, household.id);
}

async function removeCompletion(db: Db, household: Household, completion: TaskCompletion): Promise<boolean> {
	const undoId = crypto.randomUUID();
	const isLatest = exists(
		db
			.select({ id: tasks.id })
			.from(tasks)
			.where(and(eq(tasks.id, completion.taskId), sql`${lastCompletionId} is ${completion.id}`))
	);
	const potBalance = sql<number>`(select ${households.pointsBalance} from ${households} where ${households.id} = ${household.id})`;
	const enoughPoints = gte(potBalance, completion.pointsAwarded);
	const marked = exists(
		db.select({ id: taskCompletions.id }).from(taskCompletions).where(eq(taskCompletions.id, undoId))
	);

	const [renamed] = await db.batch([
		db
			.update(taskCompletions)
			.set({ id: undoId })
			.where(
				and(
					eq(taskCompletions.id, completion.id),
					eq(taskCompletions.householdId, household.id),
					isLatest,
					enoughPoints
				)
			)
			.returning({ id: taskCompletions.id }),
		addPoints(db, household.id, -completion.pointsAwarded, marked),
		db
			.update(tasks)
			.set({ nextDueOn: completion.previousDueOn, active: true, skippedFromOn: null, skippedAt: null })
			.where(and(eq(tasks.id, completion.taskId), marked)),
		db.delete(taskCompletions).where(eq(taskCompletions.id, undoId))
	]);
	return renamed.length > 0;
}
