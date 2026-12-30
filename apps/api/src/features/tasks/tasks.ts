import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { todayIn, type TaskInput, type TaskUpdateInput } from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { tasks, type Household, type Task } from '../../lib/db/schema.ts';
import { toCard, toColumns, toRecurrence } from './task-card.ts';

export const liveTask = (householdId: string) => and(eq(tasks.householdId, householdId), isNull(tasks.deletedAt));

export async function requireTask(db: Db, householdId: string, taskId: string): Promise<Task> {
	const task = await db.query.tasks.findFirst({ where: and(eq(tasks.id, taskId), liveTask(householdId)) });
	if (!task) throw new HTTPException(404, { message: 'Tâche introuvable.' });
	return task;
}

export async function listTasks(db: Db, householdId: string) {
	const rows = await db
		.select()
		.from(tasks)
		.where(liveTask(householdId))
		.orderBy(desc(tasks.active), asc(tasks.nextDueOn), asc(tasks.title));
	return rows.map(toCard);
}

export async function readTask(db: Db, householdId: string, taskId: string) {
	const task = await requireTask(db, householdId, taskId);
	return { ...toCard(task), recurrence: toRecurrence(task) };
}

export async function createTask(db: Db, householdId: string, input: TaskInput) {
	const id = crypto.randomUUID();
	await db.insert(tasks).values({ ...toColumns(input), id, householdId });
	return { id };
}

export async function updateTask(db: Db, householdId: string, taskId: string, input: TaskUpdateInput) {
	const { seenDueOn, ...task } = input;
	const updated = await db
		.update(tasks)
		.set({ ...toColumns(task), skippedFromOn: null, skippedAt: null })
		.where(and(eq(tasks.id, taskId), liveTask(householdId), eq(tasks.nextDueOn, seenDueOn)))
		.returning({ id: tasks.id });
	if (updated.length > 0) return;

	const kept = await db.$count(tasks, and(eq(tasks.id, taskId), liveTask(householdId)));
	if (kept === 0) throw new HTTPException(404, { message: 'Tâche introuvable.' });
	throw new HTTPException(409, { message: 'Cette tâche a changé entre-temps. Recharge-la avant de la modifier.' });
}

export async function setTaskActivity(db: Db, household: Household, taskId: string, active: boolean) {
	const today = todayIn(household.timezone);
	const updated = await db
		.update(tasks)
		.set(active ? { active, nextDueOn: sql`max(${tasks.nextDueOn}, ${today})` } : { active })
		.where(and(eq(tasks.id, taskId), liveTask(household.id)))
		.returning({ id: tasks.id });
	if (updated.length === 0) throw new HTTPException(404, { message: 'Tâche introuvable.' });
}

export async function setTaskShared(db: Db, householdId: string, taskId: string, shared: boolean) {
	const updated = await db
		.update(tasks)
		.set({ shared })
		.where(and(eq(tasks.id, taskId), liveTask(householdId)))
		.returning({ id: tasks.id });
	if (updated.length === 0) throw new HTTPException(404, { message: 'Tâche introuvable.' });
}

export async function deleteTask(db: Db, householdId: string, taskId: string) {
	const deleted = await db
		.update(tasks)
		.set({ deletedAt: new Date() })
		.where(and(eq(tasks.id, taskId), liveTask(householdId)))
		.returning({ id: tasks.id });
	if (deleted.length === 0) throw new HTTPException(404, { message: 'Tâche introuvable.' });
}
