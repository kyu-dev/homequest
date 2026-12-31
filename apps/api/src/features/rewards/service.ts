import { and, asc, desc, eq, exists, gte, isNotNull, isNull, ne, sql } from 'drizzle-orm';
import { addDays, daysBetween, startOfWeek, todayIn, type RewardInput } from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { changePotBalance } from '../../lib/db/pot.ts';
import {
	households,
	rewardRedemptions,
	rewards,
	taskCompletions,
	type Household,
	type Member,
	type Reward
} from '../../lib/db/schema.ts';

const rewardNotFound = () => new HTTPException(404, { message: 'Récompense introuvable.' });

const liveReward = (householdId: string) => and(eq(rewards.householdId, householdId), isNull(rewards.deletedAt));

async function requireReward(db: Db, householdId: string, rewardId: string): Promise<Reward> {
	const reward = await db.query.rewards.findFirst({
		where: and(eq(rewards.id, rewardId), liveReward(householdId))
	});
	if (!reward) throw rewardNotFound();
	return reward;
}

const toReward = ({ id, title, icon, costPoints, pinned }: Reward) => ({
	id,
	title,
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

async function readRewards(db: Db, householdId: string) {
	const rows = await db
		.select()
		.from(rewards)
		.where(liveReward(householdId))
		.orderBy(desc(rewards.pinned), asc(rewards.costPoints));
	return rows.map(toReward);
}

export async function readPotView(db: Db, household: Household) {
	const [rewardList, week] = await Promise.all([readRewards(db, household.id), readWeek(db, household)]);
	return { rewards: rewardList, week, completedQuests: [] };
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
};

const redemptionSummary = ({ title, icon, costPoints }: Reward) => ({ title, icon, points: costPoints });

async function recordRedemption(db: Db, reward: Reward, request: RedemptionRequest) {
	const { household, member } = request;
	const id = crypto.randomUUID();
	const redeemedAt = new Date();
	const redemptionRecorded = exists(
		db.select({ id: rewardRedemptions.id }).from(rewardRedemptions).where(eq(rewardRedemptions.id, id))
	);
	const enoughPoints = gte(households.pointsBalance, reward.costPoints);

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
						redeemedAt: sql<Date>`${redeemedAt.getTime()}`.as('redeemed_at')
					})
					.from(rewards)
					.innerJoin(households, eq(households.id, rewards.householdId))
					.where(and(liveReward(household.id), eq(rewards.id, reward.id), enoughPoints))
			)
			.returning({ id: rewardRedemptions.id }),
		changePotBalance(db, household.id, -reward.costPoints, redemptionRecorded),
		db
			.update(rewards)
			.set({ deletedAt: redeemedAt, pinned: false })
			.where(and(eq(rewards.id, reward.id), redemptionRecorded))
	]);
	return inserted.length > 0;
}

async function isUnlocked(db: Db, rewardId: string): Promise<boolean> {
	const redemption = db
		.select({ id: rewardRedemptions.id })
		.from(rewardRedemptions)
		.where(eq(rewardRedemptions.rewardId, rewardId));
	const count = await db.$count(
		rewards,
		and(eq(rewards.id, rewardId), isNotNull(rewards.deletedAt), exists(redemption))
	);
	return count > 0;
}

export async function redeemReward(db: Db, request: RedemptionRequest) {
	const { household, rewardId } = request;
	const reward = await db.query.rewards.findFirst({
		where: and(eq(rewards.id, rewardId), eq(rewards.householdId, household.id))
	});
	if (!reward) throw rewardNotFound();

	const debited = await recordRedemption(db, reward, request);
	if (debited || (await isUnlocked(db, reward.id))) return { ...redemptionSummary(reward), debited };

	await requireReward(db, household.id, reward.id);
	throw new HTTPException(409, { message: 'Pas encore assez de points dans la cagnotte.' });
}
