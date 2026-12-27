import { and, desc, eq } from 'drizzle-orm';
import { ROOMS } from '#lib/constants.ts';
import { isIsoDate } from '#lib/dates.ts';
import { firstDueOn, nextDueAfterCompletion, recurrenceTypes, toRecurrence, type Recurrence, type RecurrenceType } from '#lib/recurrence.ts';
import { getDb } from './db';
import { taskCompletions, tasks, type Household, type Member } from './db/schema';
import { FormError, readEmoji, readInt, readText } from './forms';
import { addPoints, householdToday, recomputeStreak } from './household';

const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000;

export function readTaskForm(form: FormData, today: string) {
	const recurrenceType = String(form.get('recurrenceType') ?? '') as RecurrenceType;
	if (!recurrenceTypes.includes(recurrenceType)) throw new FormError('Récurrence invalide.');

	const recurrenceInterval =
		recurrenceType === 'every_n_days' || recurrenceType === 'monthly'
			? readInt(form, 'recurrenceInterval', { label: 'Intervalle', min: 1, max: 365 })
			: 1;
	const recurrenceDays =
		recurrenceType === 'weekly_days'
			? [...new Set(form.getAll('recurrenceDays').map(Number))].filter((day) => Number.isInteger(day) && day >= 0 && day <= 6).sort()
			: [];
	if (recurrenceType === 'weekly_days' && recurrenceDays.length === 0) {
		throw new FormError('Choisis au moins un jour de la semaine.');
	}

	const startOn = String(form.get('nextDueOn') ?? '') || today;
	if (!isIsoDate(startOn)) throw new FormError('Date invalide.');

	const room = readText(form, 'room', { label: 'Pièce', max: 30 });
	const recurrence = toRecurrence({
		recurrenceType,
		recurrenceInterval,
		recurrenceDaysJson: JSON.stringify(recurrenceDays)
	});

	return {
		title: readText(form, 'title', { label: 'Titre', max: 60 }),
		room: ROOMS.includes(room) ? room : 'Autre',
		iconEmoji: readEmoji(form, 'iconEmoji', '🧹'),
		points: readInt(form, 'points', { label: 'Points', min: 1, max: 100 }),
		recurrenceType,
		recurrenceInterval,
		recurrenceDaysJson: JSON.stringify(recurrenceDays),
		nextDueOn: firstDueOn(recurrence, startOn)
	};
}

export async function findTask(householdId: string, taskId: string) {
	return getDb().query.tasks.findFirst({
		where: and(eq(tasks.id, taskId), eq(tasks.householdId, householdId))
	});
}

export async function completeTask(household: Household, member: Member, taskId: string) {
	const task = await findTask(household.id, taskId);
	if (!task || !task.active) throw new FormError('Cette tâche n’est plus disponible.');

	const today = householdToday(household);
	const recurrence: Recurrence = toRecurrence(task);
	const nextDueOn = nextDueAfterCompletion(recurrence, today);
	const completionId = crypto.randomUUID();

	const db = getDb();
	await db.batch([
		db.insert(taskCompletions).values({
			id: completionId,
			householdId: household.id,
			taskId: task.id,
			memberId: member.id,
			pointsAwarded: task.points,
			completedOn: today,
			previousDueOn: task.nextDueOn
		}),
		db
			.update(tasks)
			.set(nextDueOn ? { nextDueOn } : { active: false })
			.where(eq(tasks.id, task.id)),
		addPoints(household.id, task.points)
	]);
	await recomputeStreak(household.id);

	return { completionId, points: task.points, title: task.title };
}

export async function undoCompletion(household: Household, completionId: string) {
	const db = getDb();
	const completion = await db.query.taskCompletions.findFirst({
		where: and(eq(taskCompletions.id, completionId), eq(taskCompletions.householdId, household.id))
	});
	if (!completion) throw new FormError('Complétion introuvable.');
	if (Date.now() - completion.completedAt.getTime() > UNDO_WINDOW_MS) {
		throw new FormError('Trop tard pour annuler cette complétion.');
	}

	const latest = await db.query.taskCompletions.findFirst({
		where: eq(taskCompletions.taskId, completion.taskId),
		orderBy: desc(taskCompletions.completedAt)
	});
	if (latest?.id !== completion.id) throw new FormError('Seule la dernière complétion de cette tâche peut être annulée.');

	await db.batch([
		db.delete(taskCompletions).where(eq(taskCompletions.id, completion.id)),
		db
			.update(tasks)
			.set({ nextDueOn: completion.previousDueOn, active: true })
			.where(eq(tasks.id, completion.taskId)),
		addPoints(household.id, -completion.pointsAwarded)
	]);
	await recomputeStreak(household.id);
}

export function canUndo(completedAt: Date) {
	return Date.now() - completedAt.getTime() <= UNDO_WINDOW_MS;
}
