import { and, asc, desc, eq, exists, gte, isNotNull, isNull, lte, ne, sql } from 'drizzle-orm';
import {
	addDays,
	boostedPoints,
	canSkip,
	canUndo,
	computeStreak,
	describeRecurrence,
	firstDueOn,
	nextDueAfterCompletion,
	pickBoost,
	todayIn,
	UNDO_WINDOW_MS,
	type Recurrence,
	type SkipInput,
	type TaskInput,
	type TaskUpdateInput
} from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { listActiveBoosts } from '../../lib/db/boosts.ts';
import { addPoints } from '../../lib/db/pot.ts';
import {
	households,
	members,
	skipDays,
	taskCompletions,
	tasks,
	type Household,
	type Member,
	type Task
} from '../../lib/db/schema.ts';

const SOON_DAYS = 7;

const liveTask = (householdId: string) => and(eq(tasks.householdId, householdId), isNull(tasks.deletedAt));

const lastCompletionId = sql<string | null>`(
	select latest.id from ${taskCompletions} as latest
	where latest.task_id = ${tasks}.id
	order by latest.completed_at desc limit 1
)`;

function parseWeekdays(json: string): number[] {
	const days: unknown = JSON.parse(json);
	return Array.isArray(days) ? days.filter((day): day is number => Number.isInteger(day)) : [];
}

function toRecurrence({ recurrenceType: type, recurrenceInterval: interval, recurrenceDaysJson }: Task): Recurrence {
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

function toColumns({ recurrence, startOn, ...task }: Omit<TaskInput, 'shared'> & { shared?: boolean | undefined }) {
	return {
		...task,
		recurrenceType: recurrence.type,
		recurrenceInterval: 'interval' in recurrence ? recurrence.interval : 1,
		recurrenceDaysJson: JSON.stringify('days' in recurrence ? recurrence.days : []),
		nextDueOn: firstDueOn(recurrence, startOn)
	};
}

function toCard(task: Task) {
	const { id, title, room, icon, points, nextDueOn, active, shared } = task;
	const recurring = task.recurrenceType !== 'once';
	return {
		id,
		title,
		room,
		icon,
		points,
		nextDueOn,
		active,
		shared,
		recurring,
		recurrenceLabel: describeRecurrence(toRecurrence(task))
	};
}

async function requireTask(db: Db, householdId: string, taskId: string): Promise<Task> {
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

export async function planDay(db: Db, household: Household) {
	const today = todayIn(household.timezone);
	const now = Date.now();
	const [upcoming, doneToday, people, activeBoosts] = await Promise.all([
		db
			.select({ task: tasks, lastCompletionId })
			.from(tasks)
			.where(and(liveTask(household.id), eq(tasks.active, true), lte(tasks.nextDueOn, addDays(today, SOON_DAYS))))
			.orderBy(asc(tasks.nextDueOn), asc(tasks.title)),
		db
			.select({
				id: taskCompletions.id,
				pointsAwarded: taskCompletions.pointsAwarded,
				completedAt: taskCompletions.completedAt,
				title: tasks.title,
				icon: tasks.icon,
				memberName: members.name,
				shared: taskCompletions.shared,
				multiplier: taskCompletions.multiplier,
				lastCompletionId
			})
			.from(taskCompletions)
			.innerJoin(tasks, eq(tasks.id, taskCompletions.taskId))
			.leftJoin(members, eq(members.id, taskCompletions.memberId))
			.where(and(eq(taskCompletions.householdId, household.id), eq(taskCompletions.completedOn, today)))
			.orderBy(desc(taskCompletions.completedAt)),
		db
			.select({ name: members.name })
			.from(members)
			.where(eq(members.householdId, household.id))
			.orderBy(asc(members.createdAt), asc(members.id)),
		listActiveBoosts(db, household.id, now)
	]);
	const participantNames = people.map(({ name }) => name);
	const cards = upcoming.map((row) => {
		const boost = pickBoost(activeBoosts, row.task.room, now);
		return {
			...toCard(row.task),
			lastCompletionId: row.lastCompletionId,
			boostMultiplier: boost?.multiplier ?? 1,
			boostedPoints: boostedPoints(row.task.points, boost)
		};
	});

	return {
		overdue: cards.filter((task) => task.nextDueOn < today),
		dueToday: cards.filter((task) => task.nextDueOn === today),
		soon: cards.filter((task) => task.nextDueOn > today),
		boosts: activeBoosts.sort((a, b) => a.endsAt - b.endsAt),
		doneToday: doneToday.map(({ lastCompletionId, ...completion }) => ({
			...completion,
			participantNames: completion.shared ? participantNames : completion.memberName ? [completion.memberName] : [],
			undoable: completion.id === lastCompletionId && canUndo(completion.completedAt)
		}))
	};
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

async function refreshStreak(db: Db, householdId: string) {
	const [rows, skipped] = await Promise.all([
		db
			.selectDistinct({ day: taskCompletions.completedOn })
			.from(taskCompletions)
			.where(eq(taskCompletions.householdId, householdId)),
		db.select({ day: skipDays.day }).from(skipDays).where(eq(skipDays.householdId, householdId))
	]);
	const { count, lastDay } = computeStreak(
		rows.map(({ day }) => day),
		skipped.map(({ day }) => day)
	);
	await db
		.update(households)
		.set({ streakCount: count, lastActivityDate: lastDay })
		.where(eq(households.id, householdId));
}

function findLatestCompletion(db: Db, taskId: string) {
	return db.query.taskCompletions.findFirst({
		where: eq(taskCompletions.taskId, taskId),
		orderBy: desc(taskCompletions.completedAt)
	});
}

export async function completeTask(
	db: Db,
	household: Household,
	member: Member,
	taskId: string,
	seenCompletionId: string | null,
	seenDueOn?: string
) {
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
	const [, , undone] = await db.batch([
		db
			.update(tasks)
			.set({ nextDueOn: completion.previousDueOn, active: true, skippedFromOn: null, skippedAt: null })
			.where(and(eq(tasks.id, completion.taskId), isLatest)),
		addPoints(db, household.id, -completion.pointsAwarded, isLatest),
		db
			.delete(taskCompletions)
			.where(and(eq(taskCompletions.id, completion.id), isLatest))
			.returning({ id: taskCompletions.id })
	]);
	if (undone.length === 0)
		throw new HTTPException(409, { message: 'Seule la dernière complétion de cette tâche peut être annulée.' });
	await refreshStreak(db, household.id);
}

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
	if (!task.active || !nextDueOn || !canSkip(recurrence, seenDueOn, today))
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
		await recordSkipDay(db, household.id, current.skippedAt ? todayIn(household.timezone, current.skippedAt) : today);
		return { title: task.title, skipped: false, nextDueOn: current.nextDueOn };
	}
	throw new HTTPException(409, { message: 'Cette tâche a changé entre-temps.' });
}

async function recordSkipDay(db: Db, householdId: string, day: string) {
	await db.insert(skipDays).values({ householdId, day }).onConflictDoNothing();
	await refreshStreak(db, householdId);
}

async function releaseSkipDay(db: Db, household: Household, skippedAt: Date, exceptTaskId: string) {
	const day = todayIn(household.timezone, skippedAt);
	const others = await db
		.select({ skippedAt: tasks.skippedAt })
		.from(tasks)
		.where(and(eq(tasks.householdId, household.id), isNotNull(tasks.skippedAt), ne(tasks.id, exceptTaskId)));
	const stillSkipped = others.some((other) => other.skippedAt && todayIn(household.timezone, other.skippedAt) === day);
	if (!stillSkipped)
		await db.delete(skipDays).where(and(eq(skipDays.householdId, household.id), eq(skipDays.day, day)));
	await refreshStreak(db, household.id);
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
