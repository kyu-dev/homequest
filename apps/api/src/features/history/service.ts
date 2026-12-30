import { and, desc, eq, gte } from 'drizzle-orm';
import { creditShares, dayIn, participantNames, startOfWeek, todayIn } from '@homequest/domain';
import type { Db } from '../../lib/db/index.ts';
import { listMembers } from '../../lib/db/members.ts';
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
	participantNames: string[];
	multiplier: number;
	points: number;
};

function readCompletions(db: Db, householdId: string) {
	return db
		.select({
			id: taskCompletions.id,
			at: taskCompletions.completedAt,
			points: taskCompletions.pointsAwarded,
			title: tasks.title,
			icon: tasks.icon,
			shared: taskCompletions.shared,
			multiplier: taskCompletions.multiplier,
			memberName: members.name
		})
		.from(taskCompletions)
		.innerJoin(tasks, eq(tasks.id, taskCompletions.taskId))
		.leftJoin(members, eq(members.id, taskCompletions.memberId))
		.where(eq(taskCompletions.householdId, householdId))
		.orderBy(desc(taskCompletions.completedAt))
		.limit(FEED_LIMIT);
}

function readCompletedQuests(db: Db, householdId: string) {
	return db
		.select()
		.from(quests)
		.where(and(eq(quests.householdId, householdId), eq(quests.status, 'completed')))
		.orderBy(desc(quests.completedAt))
		.limit(FEED_LIMIT);
}

function readRedemptions(db: Db, householdId: string) {
	return db
		.select({
			id: rewardRedemptions.id,
			at: rewardRedemptions.redeemedAt,
			points: rewardRedemptions.pointsSpent,
			title: rewards.title,
			icon: rewards.icon,
			memberName: members.name
		})
		.from(rewardRedemptions)
		.innerJoin(rewards, eq(rewards.id, rewardRedemptions.rewardId))
		.leftJoin(members, eq(members.id, rewardRedemptions.memberId))
		.where(eq(rewardRedemptions.householdId, householdId))
		.orderBy(desc(rewardRedemptions.redeemedAt))
		.limit(FEED_LIMIT);
}

function readCompletionsSince(db: Db, householdId: string, firstDay: string) {
	return db
		.select({
			memberId: taskCompletions.memberId,
			shared: taskCompletions.shared,
			points: taskCompletions.pointsAwarded
		})
		.from(taskCompletions)
		.where(and(eq(taskCompletions.householdId, householdId), gte(taskCompletions.completedOn, firstDay)));
}

async function readFeed(db: Db, householdId: string, weekStart: string) {
	const [completions, completedQuests, redemptions, weekCompletions, householdMembers] = await Promise.all([
		readCompletions(db, householdId),
		readCompletedQuests(db, householdId),
		readRedemptions(db, householdId),
		readCompletionsSince(db, householdId, weekStart),
		listMembers(db, householdId)
	]);
	return { completions, completedQuests, redemptions, weekCompletions, householdMembers };
}

type Feed = Awaited<ReturnType<typeof readFeed>>;

function feedEvents(feed: Feed, timezone: string): HistoryEvent[] {
	const householdNames = feed.householdMembers.map(({ name }) => name);
	const events: HistoryEvent[] = [
		...feed.completions.map(({ shared, ...row }) => ({
			...row,
			kind: 'task' as const,
			day: dayIn(timezone, row.at),
			participantNames: participantNames({ shared, memberName: row.memberName }, householdNames)
		})),
		...feed.completedQuests.map((quest) => {
			const at = quest.completedAt ?? quest.createdAt;
			return {
				id: quest.id,
				kind: 'quest' as const,
				at,
				day: dayIn(timezone, at),
				icon: quest.icon,
				title: quest.title,
				memberName: null,
				participantNames: [],
				multiplier: 1,
				points: quest.bonusPoints
			};
		}),
		...feed.redemptions.map((row) => ({
			...row,
			kind: 'reward' as const,
			day: dayIn(timezone, row.at),
			participantNames: row.memberName ? [row.memberName] : [],
			multiplier: 1,
			points: -row.points
		}))
	];
	return events.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, FEED_LIMIT);
}

function groupByDay(events: HistoryEvent[]): { day: string; events: HistoryEvent[] }[] {
	const days: { day: string; events: HistoryEvent[] }[] = [];
	for (const event of events) {
		const last = days.at(-1);
		if (last?.day === event.day) last.events.push(event);
		else days.push({ day: event.day, events: [event] });
	}
	return days;
}

function weeklyRecap(feed: Feed, weekStart: string, timezone: string) {
	const questBonus = feed.completedQuests
		.filter((quest) => quest.completedAt && dayIn(timezone, quest.completedAt) >= weekStart)
		.reduce((total, quest) => total + quest.bonusPoints, 0);

	const memberIds = feed.householdMembers.map(({ id }) => id);
	const byMember = new Map<string | null, { memberId: string | null; tasksDone: number; points: number }>();
	for (const row of feed.weekCompletions) {
		for (const { memberId, points } of creditShares(row, memberIds)) {
			const entry = byMember.get(memberId) ?? { memberId, tasksDone: 0, points: 0 };
			entry.tasksDone += 1;
			entry.points += points;
			byMember.set(memberId, entry);
		}
	}

	return {
		byMember: [...byMember.values()],
		tasksDone: feed.weekCompletions.length,
		pointsEarned: feed.weekCompletions.reduce((total, row) => total + row.points, questBonus)
	};
}

export async function readHistory(db: Db, household: Household) {
	const weekStart = startOfWeek(todayIn(household.timezone));
	const feed = await readFeed(db, household.id, weekStart);
	return {
		days: groupByDay(feedEvents(feed, household.timezone)),
		weekly: weeklyRecap(feed, weekStart, household.timezone)
	};
}
