import { and, asc, desc, eq, exists, gte, isNull, ne, sql } from 'drizzle-orm';
import { addDays, daysBetween, startOfWeek, todayIn, type RewardInput } from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { changePotBalance } from '../../lib/db/pot.ts';
import {
	households,
	quests,
	rewardRedemptions,
	rewards,
	taskCompletions,
	type Household,
	type Member,
	type Reward
} from '../../lib/db/schema.ts';

const COMPLETED_QUESTS_SHOWN = 10;

const rewardNotFound = () => new HTTPException(404, { message: 'Récompense introuvable.' });

const liveReward = (householdId: string) => and(eq(rewards.householdId, householdId), isNull(rewards.deletedAt));

const lastRedemptionId = sql<string | null>`(
	select latest.id from ${rewardRedemptions} as latest
	where latest.household_id = ${rewards}.household_id and latest.reward_id = ${rewards}.id
	order by latest.redeemed_at desc, latest.rowid desc limit 1
)`;

async function requireReward(db: Db, householdId: string, rewardId: string): Promise<Reward> {
	const reward = await db.query.rewards.findFirst({
		where: and(eq(rewards.id, rewardId), liveReward(householdId))
	});
	if (!reward) throw rewardNotFound();
	return reward;
}

const toReward = ({ id, title, description, icon, costPoints, pinned }: Reward) => ({
	id,
	title,
	description,
	icon,
	costPoints,
	pinned
});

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

const questsWithStatus = (householdId: string, status: 'active' | 'completed') =>
	and(eq(quests.householdId, householdId), eq(quests.status, status));

function readActiveQuests(db: Db, householdId: string) {
	return db.select().from(quests).where(questsWithStatus(householdId, 'active')).orderBy(asc(quests.createdAt));
}

function readCompletedQuests(db: Db, householdId: string) {
	return db
		.select()
		.from(quests)
		.where(questsWithStatus(householdId, 'completed'))
		.orderBy(desc(quests.completedAt))
		.limit(COMPLETED_QUESTS_SHOWN);
}

async function readRewards(db: Db, householdId: string) {
	const rows = await db
		.select({ reward: rewards, lastRedemptionId })
		.from(rewards)
		.where(liveReward(householdId))
		.orderBy(desc(rewards.pinned), asc(rewards.costPoints));
	return rows.map((row) => ({ ...toReward(row.reward), lastRedemptionId: row.lastRedemptionId }));
}

export async function readPotView(db: Db, household: Household) {
	const [rewardList, activeQuests, completedQuests, week] = await Promise.all([
		readRewards(db, household.id),
		readActiveQuests(db, household.id),
		readCompletedQuests(db, household.id),
		readWeek(db, household)
	]);
	return { rewards: rewardList, activeQuests, completedQuests, week };
}

export async function readPinnedReward(db: Db, householdId: string) {
	const reward = await db.query.rewards.findFirst({
		where: and(liveReward(householdId), eq(rewards.pinned, true))
	});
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
	const updated = await db
		.update(rewards)
		.set(input)
		.where(and(eq(rewards.id, rewardId), liveReward(householdId)))
		.returning({ id: rewards.id });
	if (updated.length === 0) throw rewardNotFound();
}

export async function deleteReward(db: Db, householdId: string, rewardId: string) {
	const deleted = await db
		.update(rewards)
		.set({ deletedAt: new Date(), pinned: false })
		.where(and(eq(rewards.id, rewardId), liveReward(householdId)))
		.returning({ id: rewards.id });
	if (deleted.length === 0) throw rewardNotFound();
}

export async function pinReward(db: Db, householdId: string, rewardId: string, pinned: boolean) {
	const target = and(eq(rewards.id, rewardId), liveReward(householdId));
	const targetExists = exists(db.select({ id: rewards.id }).from(rewards).where(target));
	const otherLiveRewards = and(liveReward(householdId), ne(rewards.id, rewardId), targetExists);
	const [set] = await db.batch([
		db.update(rewards).set({ pinned }).where(target).returning({ id: rewards.id }),
		db.update(rewards).set({ pinned: false }).where(otherLiveRewards)
	]);
	if (set.length === 0) throw rewardNotFound();
}

type RedemptionRequest = {
	household: Household;
	member: Member;
	rewardId: string;
	seenRedemptionId: string | null;
};

const redemptionSummary = ({ title, icon, costPoints }: Reward) => ({ title, icon, points: costPoints });

async function recordRedemption(db: Db, reward: Reward, request: RedemptionRequest) {
	const { household, member, seenRedemptionId } = request;
	const id = crypto.randomUUID();
	const redemptionRecorded = exists(
		db.select({ id: rewardRedemptions.id }).from(rewardRedemptions).where(eq(rewardRedemptions.id, id))
	);
	const enoughPoints = gte(households.pointsBalance, reward.costPoints);
	const noNewerRedemption = sql`${lastRedemptionId} is ${seenRedemptionId}`;

	const [inserted] = await db.batch([
		db
			.insert(rewardRedemptions)
			.select(
				db
					.select({
						id: sql<string>`${id}`.as('id'),
						householdId: rewards.householdId,
						rewardId: sql<string>`${rewards.id}`.as('reward_id'),
						memberId: sql<string>`${member.id}`.as('member_id'),
						pointsSpent: sql<number>`${reward.costPoints}`.as('points_spent'),
						redeemedAt: sql<Date>`${Date.now()}`.as('redeemed_at')
					})
					.from(rewards)
					.innerJoin(households, eq(households.id, rewards.householdId))
					.where(and(liveReward(household.id), eq(rewards.id, reward.id), enoughPoints, noNewerRedemption))
			)
			.returning({ id: rewardRedemptions.id }),
		changePotBalance(db, household.id, -reward.costPoints, redemptionRecorded)
	]);
	return inserted.length > 0;
}

async function readLastRedemptionId(db: Db, rewardId: string) {
	const [row] = await db.select({ id: lastRedemptionId }).from(rewards).where(eq(rewards.id, rewardId));
	return row?.id ?? null;
}

export async function redeemReward(db: Db, request: RedemptionRequest) {
	const { household, rewardId, seenRedemptionId } = request;
	const reward = await requireReward(db, household.id, rewardId);
	const debited = await recordRedemption(db, reward, request);
	if (debited) return { ...redemptionSummary(reward), debited: true };

	const latestId = await readLastRedemptionId(db, reward.id);
	if (!latestId || latestId === seenRedemptionId)
		throw new HTTPException(409, { message: 'Pas encore assez de points dans la cagnotte.' });
	return { ...redemptionSummary(reward), debited: false };
}
