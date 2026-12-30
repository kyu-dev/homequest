import { and, asc, desc, eq, lte } from 'drizzle-orm';
import { addDays, boostedPoints, canUndo, pickBoost, todayIn } from '@homequest/domain';
import type { Db } from '../../lib/db/index.ts';
import { listActiveBoosts } from '../../lib/db/boosts.ts';
import { members, taskCompletions, tasks, type Household } from '../../lib/db/schema.ts';
import { lastCompletionId } from './completions.ts';
import { toCard } from './task-card.ts';
import { liveTask } from './tasks.ts';

const SOON_DAYS = 7;

function readUpcoming(db: Db, householdId: string, today: string) {
	return db
		.select({ task: tasks, lastCompletionId })
		.from(tasks)
		.where(and(liveTask(householdId), eq(tasks.active, true), lte(tasks.nextDueOn, addDays(today, SOON_DAYS))))
		.orderBy(asc(tasks.nextDueOn), asc(tasks.title));
}

function readDoneToday(db: Db, householdId: string, today: string) {
	return db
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
		.where(and(eq(taskCompletions.householdId, householdId), eq(taskCompletions.completedOn, today)))
		.orderBy(desc(taskCompletions.completedAt));
}

function participantNames(shared: boolean, memberName: string | null, householdNames: string[]): string[] {
	if (shared) return householdNames;
	return memberName ? [memberName] : [];
}

export async function planDay(db: Db, household: Household) {
	const today = todayIn(household.timezone);
	const now = Date.now();
	const [upcoming, doneToday, people, activeBoosts] = await Promise.all([
		readUpcoming(db, household.id, today),
		readDoneToday(db, household.id, today),
		db
			.select({ name: members.name })
			.from(members)
			.where(eq(members.householdId, household.id))
			.orderBy(asc(members.createdAt), asc(members.id)),
		listActiveBoosts(db, household.id, now)
	]);
	const householdNames = people.map(({ name }) => name);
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
		boosts: activeBoosts,
		doneToday: doneToday.map(({ lastCompletionId, ...completion }) => ({
			...completion,
			participantNames: participantNames(completion.shared, completion.memberName, householdNames),
			undoable: completion.id === lastCompletionId && canUndo(completion.completedAt)
		}))
	};
}
