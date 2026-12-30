import { and, asc, desc, eq, lte } from 'drizzle-orm';
import { addDays, canUndo, countsForQuest, describeQuestGoal, participantNames, todayIn } from '@homequest/domain';
import type { Db } from '../../lib/db/index.ts';
import { listMembers } from '../../lib/db/members.ts';
import { findOpenQuest } from '../../lib/db/quests.ts';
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
			lastCompletionId
		})
		.from(taskCompletions)
		.innerJoin(tasks, eq(tasks.id, taskCompletions.taskId))
		.leftJoin(members, eq(members.id, taskCompletions.memberId))
		.where(and(eq(taskCompletions.householdId, householdId), eq(taskCompletions.completedOn, today)))
		.orderBy(desc(taskCompletions.completedAt));
}

type OpenQuest = NonNullable<Awaited<ReturnType<typeof findOpenQuest>>>;

const toQuestCard = (quest: OpenQuest) => ({
	id: quest.id,
	title: quest.title,
	icon: quest.icon,
	goal: describeQuestGoal(quest),
	targetCount: quest.targetCount,
	doneCount: Math.min(quest.doneCount, quest.targetCount),
	bonusPoints: quest.bonusPoints,
	endsAt: quest.endsAt,
	won: quest.status === 'completed'
});

export async function planDay(db: Db, household: Household) {
	const today = todayIn(household.timezone);
	const [upcoming, doneToday, householdMembers, openQuest] = await Promise.all([
		readUpcoming(db, household.id, today),
		readDoneToday(db, household.id, today),
		listMembers(db, household.id),
		findOpenQuest(db, household.id, new Date())
	]);
	const householdNames = householdMembers.map(({ name }) => name);
	const cards = upcoming.map(({ task, lastCompletionId }) => ({
		...toCard(task),
		lastCompletionId,
		inQuest: openQuest?.status === 'active' && countsForQuest(openQuest, task, today)
	}));

	return {
		quest: openQuest && toQuestCard(openQuest),
		overdue: cards.filter((task) => task.nextDueOn < today),
		dueToday: cards.filter((task) => task.nextDueOn === today),
		soon: cards.filter((task) => task.nextDueOn > today),
		doneToday: doneToday.map(({ lastCompletionId, ...completion }) => ({
			...completion,
			participantNames: participantNames(completion, householdNames),
			undoable: completion.id === lastCompletionId && canUndo(completion.completedAt)
		}))
	};
}
