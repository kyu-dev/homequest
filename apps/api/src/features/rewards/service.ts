import { and, asc, desc, eq, exists, gte, lt, ne, sql } from 'drizzle-orm';
import { addDays, canUnlock, daysBetween, startOfWeek, todayIn, type QuestInput, type RewardInput } from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { addPoints } from '../../lib/db/pot.ts';
import { households, quests, rewardRedemptions, rewards, taskCompletions, type Household, type Member, type Reward } from '../../lib/db/schema.ts';

const COMPLETED_QUESTS_SHOWN = 10;

async function requireReward(db: Db, householdId: string, rewardId: string): Promise<Reward> {
	const reward = await db.query.rewards.findFirst({ where: and(eq(rewards.id, rewardId), eq(rewards.householdId, householdId)) });
	if (!reward) throw new HTTPException(404, { message: 'Récompense introuvable.' });
	return reward;
}

const toReward = ({ id, title, description, icon, costPoints, pinned }: Reward) => ({ id, title, description, icon, costPoints, pinned });

async function readWeek(db: Db, household: Household) {
	const today = todayIn(household.timezone);
	const weekStart = startOfWeek(today);
	const rows = await db
		.selectDistinct({ day: taskCompletions.completedOn })
		.from(taskCompletions)
		.where(and(eq(taskCompletions.householdId, household.id), gte(taskCompletions.completedOn, weekStart)));
	const litDays = new Set(rows.map(({ day }) => day));
	return {
		done: Array.from({ length: 7 }, (_, index) => litDays.has(addDays(weekStart, index))),
		today: daysBetween(weekStart, today)
	};
}

export async function readPot(db: Db, household: Household) {
	const questsWith = (status: 'active' | 'completed') => and(eq(quests.householdId, household.id), eq(quests.status, status));
	const [rewardRows, activeQuests, completedQuests, week] = await Promise.all([
		db.select().from(rewards).where(eq(rewards.householdId, household.id)).orderBy(desc(rewards.pinned), asc(rewards.costPoints)),
		db.select().from(quests).where(questsWith('active')).orderBy(asc(quests.createdAt)),
		db.select().from(quests).where(questsWith('completed')).orderBy(desc(quests.completedAt)).limit(COMPLETED_QUESTS_SHOWN),
		readWeek(db, household)
	]);
	return { rewards: rewardRows.map(toReward), activeQuests, completedQuests, week };
}

export async function readPinnedReward(db: Db, householdId: string) {
	const reward = await db.query.rewards.findFirst({ where: and(eq(rewards.householdId, householdId), eq(rewards.pinned, true)) });
	return reward ? toReward(reward) : null;
}

export async function readReward(db: Db, householdId: string, rewardId: string) {
	return toReward(await requireReward(db, householdId, rewardId));
}

export async function createReward(db: Db, householdId: string, input: RewardInput) {
	const id = crypto.randomUUID();
	await db.insert(rewards).values({ ...input, id, householdId });
	return { id };
}

export async function updateReward(db: Db, householdId: string, rewardId: string, input: RewardInput) {
	const reward = await requireReward(db, householdId, rewardId);
	await db.update(rewards).set(input).where(eq(rewards.id, reward.id));
}

export async function deleteReward(db: Db, householdId: string, rewardId: string) {
	const reward = await requireReward(db, householdId, rewardId);
	await db.delete(rewards).where(eq(rewards.id, reward.id));
}

export async function pinReward(db: Db, householdId: string, rewardId: string, pinned: boolean) {
	const reward = await requireReward(db, householdId, rewardId);
	await db.batch([
		db
			.update(rewards)
			.set({ pinned: false })
			.where(and(eq(rewards.householdId, householdId), ne(rewards.id, reward.id))),
		db.update(rewards).set({ pinned }).where(eq(rewards.id, reward.id))
	]);
}

export async function redeemReward(db: Db, household: Household, member: Member, rewardId: string) {
	const { id, title, icon, costPoints } = await requireReward(db, household.id, rewardId);
	const tooPoor = new HTTPException(409, { message: 'Pas encore assez de points dans la cagnotte.' });
	if (!canUnlock(household.pointsBalance, costPoints)) throw tooPoor;

	const redemptionId = crypto.randomUUID();
	const [redeemed] = await db.batch([
		db
			.insert(rewardRedemptions)
			.select(
				db
					.select({
						id: sql<string>`${redemptionId}`.as('id'),
						householdId: sql<string>`${households.id}`.as('household_id'),
						rewardId: sql<string>`${id}`.as('reward_id'),
						memberId: sql<string>`${member.id}`.as('member_id'),
						pointsSpent: sql<number>`${costPoints}`.as('points_spent'),
						redeemedAt: sql<Date>`${Date.now()}`.as('redeemed_at')
					})
					.from(households)
					.where(and(eq(households.id, household.id), gte(households.pointsBalance, costPoints)))
			)
			.returning({ id: rewardRedemptions.id }),
		addPoints(db, household.id, -costPoints, exists(db.select({ id: rewardRedemptions.id }).from(rewardRedemptions).where(eq(rewardRedemptions.id, redemptionId))))
	]);
	if (redeemed.length === 0) throw tooPoor;
	return { title, icon, points: costPoints };
}

export async function createQuest(db: Db, householdId: string, input: QuestInput) {
	const id = crypto.randomUUID();
	await db.insert(quests).values({ ...input, id, householdId });
	return { id };
}

export async function advanceQuest(db: Db, householdId: string, questId: string) {
	const active = and(eq(quests.id, questId), eq(quests.householdId, householdId), eq(quests.status, 'active'));
	const reached = and(active, gte(quests.currentCount, quests.targetCount));
	const [advanced, , completed] = await db.batch([
		db
			.update(quests)
			.set({ currentCount: sql`${quests.currentCount} + 1` })
			.where(and(active, lt(quests.currentCount, quests.targetCount)))
			.returning({ id: quests.id }),
		addPoints(db, householdId, sql`(select ${quests.bonusPoints} from ${quests} where ${quests.id} = ${questId})`, exists(db.select({ id: quests.id }).from(quests).where(reached))),
		db.update(quests).set({ status: 'completed', completedAt: new Date() }).where(reached).returning()
	]);
	if (advanced.length === 0) throw new HTTPException(409, { message: 'Cette quête est déjà terminée.' });

	const quest = completed[0];
	return { completed: quest ? { title: quest.title, icon: quest.icon, points: quest.bonusPoints } : null };
}

export async function deleteQuest(db: Db, householdId: string, questId: string) {
	const deleted = await db
		.delete(quests)
		.where(and(eq(quests.id, questId), eq(quests.householdId, householdId)))
		.returning({ id: quests.id });
	if (deleted.length === 0) throw new HTTPException(404, { message: 'Quête introuvable.' });
}
