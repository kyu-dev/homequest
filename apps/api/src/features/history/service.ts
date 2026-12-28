import { and, count, desc, eq, gte, sum } from 'drizzle-orm';
import { startOfWeek, todayIn, type MascotName } from '@homequest/domain';
import type { Db } from '../../lib/db/index.ts';
import {
	members,
	quests,
	rewardRedemptions,
	rewards,
	taskCompletions,
	tasks,
	type Household
} from '../../lib/db/schema.ts';

const FEED_LIMIT = 60;

type HistoryEvent = {
	id: string;
	kind: 'task' | 'quest' | 'reward';
	at: Date;
	day: string;
	icon: string;
	title: string;
	memberName: string | null;
	memberMascot: MascotName | null;
	points: number;
};

export async function readHistory(db: Db, household: Household) {
	const weekStart = startOfWeek(todayIn(household.timezone));
	const dayOf = (date: Date) => todayIn(household.timezone, date);

	const [completions, completedQuests, redemptions, weeklyByMember] = await Promise.all([
		db
			.select({
				id: taskCompletions.id,
				at: taskCompletions.completedAt,
				points: taskCompletions.pointsAwarded,
				title: tasks.title,
				icon: tasks.icon,
				memberName: members.name,
				memberMascot: members.mascot
			})
			.from(taskCompletions)
			.innerJoin(tasks, eq(tasks.id, taskCompletions.taskId))
			.leftJoin(members, eq(members.id, taskCompletions.memberId))
			.where(eq(taskCompletions.householdId, household.id))
			.orderBy(desc(taskCompletions.completedAt))
			.limit(FEED_LIMIT),
		db
			.select()
			.from(quests)
			.where(and(eq(quests.householdId, household.id), eq(quests.status, 'completed')))
			.orderBy(desc(quests.completedAt))
			.limit(FEED_LIMIT),
		db
			.select({
				id: rewardRedemptions.id,
				at: rewardRedemptions.redeemedAt,
				points: rewardRedemptions.pointsSpent,
				title: rewards.title,
				icon: rewards.icon,
				memberName: members.name,
				memberMascot: members.mascot
			})
			.from(rewardRedemptions)
			.innerJoin(rewards, eq(rewards.id, rewardRedemptions.rewardId))
			.leftJoin(members, eq(members.id, rewardRedemptions.memberId))
			.where(eq(rewardRedemptions.householdId, household.id))
			.orderBy(desc(rewardRedemptions.redeemedAt))
			.limit(FEED_LIMIT),
		db
			.select({
				memberId: taskCompletions.memberId,
				tasksDone: count(),
				points: sum(taskCompletions.pointsAwarded).mapWith(Number)
			})
			.from(taskCompletions)
			.where(and(eq(taskCompletions.householdId, household.id), gte(taskCompletions.completedOn, weekStart)))
			.groupBy(taskCompletions.memberId)
	]);

	const events: HistoryEvent[] = [
		...completions.map((row) => ({ ...row, kind: 'task' as const, day: dayOf(row.at) })),
		...completedQuests.map((quest) => {
			const at = quest.completedAt ?? quest.createdAt;
			return {
				id: quest.id,
				kind: 'quest' as const,
				at,
				day: dayOf(at),
				icon: quest.icon,
				title: quest.title,
				memberName: null,
				memberMascot: null,
				points: quest.bonusPoints
			};
		}),
		...redemptions.map((row) => ({ ...row, kind: 'reward' as const, day: dayOf(row.at), points: -row.points }))
	]
		.sort((a, b) => b.at.getTime() - a.at.getTime())
		.slice(0, FEED_LIMIT);

	const days: { day: string; events: HistoryEvent[] }[] = [];
	for (const event of events) {
		const last = days.at(-1);
		if (last?.day === event.day) last.events.push(event);
		else days.push({ day: event.day, events: [event] });
	}

	const questBonus = completedQuests
		.filter((quest) => quest.completedAt && dayOf(quest.completedAt) >= weekStart)
		.reduce((total, quest) => total + quest.bonusPoints, 0);

	return {
		days,
		weekly: {
			byMember: weeklyByMember.map(({ memberId, tasksDone }) => ({ memberId, tasksDone })),
			tasksDone: weeklyByMember.reduce((total, row) => total + row.tasksDone, 0),
			pointsEarned: weeklyByMember.reduce((total, row) => total + row.points, questBonus)
		}
	};
}
