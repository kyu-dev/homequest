import { and, eq, gte, isNotNull, lte, ne, sql } from 'drizzle-orm';
import {
	canSkip,
	dayIn,
	isRecurring,
	nextDueAfterCompletion,
	todayIn,
	UNDO_WINDOW_MS,
	type SkipInput
} from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { skipDays, tasks, type Household } from '../../lib/db/schema.ts';
import { lastCompletionId } from './completions.ts';
import { refreshStreak } from './streak.ts';
import { toRecurrence } from './task-card.ts';
import { liveTask, requireTask } from './tasks.ts';

export async function skipTask(
	db: Db,
	household: Household,
	taskId: string,
	{ seenDueOn, lastCompletionId: seenCompletionId }: SkipInput
) {
	const task = await requireTask(db, household.id, taskId);
	const today = todayIn(household.timezone);
	const recurrence = toRecurrence(task);
	const nextDueOn = nextDueAfterCompletion(recurrence, today);
	if (!task.active || !nextDueOn || !canSkip({ recurring: isRecurring(recurrence), nextDueOn: seenDueOn }, today))
		throw new HTTPException(409, { message: 'Seule l’occurrence du jour d’une tâche récurrente peut être sautée.' });

	const skipped = await db
		.update(tasks)
		.set({ nextDueOn, skippedFromOn: seenDueOn, skippedAt: new Date() })
		.where(
			and(
				eq(tasks.id, task.id),
				liveTask(household.id),
				eq(tasks.active, true),
				eq(tasks.nextDueOn, seenDueOn),
				lte(tasks.nextDueOn, today),
				sql`${lastCompletionId} is ${seenCompletionId}`
			)
		)
		.returning({ id: tasks.id });
	if (skipped.length > 0) {
		await recordSkipDay(db, household.id, today);
		return { title: task.title, skipped: true, nextDueOn };
	}

	const current = await requireTask(db, household.id, task.id);
	if (current.skippedFromOn === seenDueOn && current.nextDueOn > today) {
		await recordSkipDay(db, household.id, current.skippedAt ? dayIn(household.timezone, current.skippedAt) : today);
		return { title: task.title, skipped: false, nextDueOn: current.nextDueOn };
	}
	throw new HTTPException(409, { message: 'Cette tâche a changé entre-temps.' });
}

export async function unskipTask(db: Db, household: Household, taskId: string) {
	const before = await requireTask(db, household.id, taskId);
	const restored = await db
		.update(tasks)
		.set({ nextDueOn: sql`${tasks.skippedFromOn}`, skippedFromOn: null, skippedAt: null })
		.where(
			and(
				eq(tasks.id, taskId),
				liveTask(household.id),
				isNotNull(tasks.skippedFromOn),
				gte(tasks.skippedAt, new Date(Date.now() - UNDO_WINDOW_MS))
			)
		)
		.returning({ id: tasks.id });
	if (restored.length > 0) {
		if (before.skippedAt) await releaseSkipDay(db, household, before.skippedAt, taskId);
		return;
	}
	throw new HTTPException(409, { message: 'Rien à annuler : cette occurrence n’a pas été sautée récemment.' });
}

async function recordSkipDay(db: Db, householdId: string, day: string) {
	await db.insert(skipDays).values({ householdId, day }).onConflictDoNothing();
	await refreshStreak(db, householdId);
}

async function releaseSkipDay(db: Db, household: Household, skippedAt: Date, exceptTaskId: string) {
	const day = dayIn(household.timezone, skippedAt);
	const others = await db
		.select({ skippedAt: tasks.skippedAt })
		.from(tasks)
		.where(and(eq(tasks.householdId, household.id), isNotNull(tasks.skippedAt), ne(tasks.id, exceptTaskId)));
	const stillSkipped = others.some((other) => other.skippedAt && dayIn(household.timezone, other.skippedAt) === day);
	if (!stillSkipped)
		await db.delete(skipDays).where(and(eq(skipDays.householdId, household.id), eq(skipDays.day, day)));
	await refreshStreak(db, household.id);
}
