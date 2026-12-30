import { and, asc, desc, eq, exists, gte, isNull, ne, sql } from 'drizzle-orm';
import { addDays, daysBetween, startOfWeek, todayIn, type RewardInput } from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { addPoints } from '../../lib/db/pot.ts';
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

const liveReward = (householdId: string) => and(eq(rewards.householdId, householdId), isNull(rewards.deletedAt));

const lastRedemptionId = sql<string | null>`(
	select latest.id from ${rewardRedemptions} as latest
	where latest.household_id = ${rewards}.household_id and latest.reward_id = ${rewards}.id
	order by latest.redeemed_at desc limit 1
)`;

async function requireReward(db: Db, householdId: string, rewardId: string): Promise<Reward> {
	const reward = await db.query.rewards.findFirst({
		where: and(eq(rewards.id, rewardId), liveReward(householdId))
	});
	if (!reward) throw new HTTPException(404, { message: 'Récompense introuvable.' });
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

export async function readPot(db: Db, household: Household) {
	const questsWith = (status: 'active' | 'completed') =>
		and(eq(quests.householdId, household.id), eq(quests.status, status));
	const [rewardRows, activeQuests, completedQuests, week] = await Promise.all([
		db
			.select({ reward: rewards, lastRedemptionId })
			.from(rewards)
			.where(liveReward(household.id))
			.orderBy(desc(rewards.pinned), asc(rewards.costPoints)),
		db.select().from(quests).where(questsWith('active')).orderBy(asc(quests.createdAt)),
		db
			.select()
			.from(quests)
			.where(questsWith('completed'))
			.orderBy(desc(quests.completedAt))
			.limit(COMPLETED_QUESTS_SHOWN),
		readWeek(db, household)
	]);
	return {
		rewards: rewardRows.map((row) => ({ ...toReward(row.reward), lastRedemptionId: row.lastRedemptionId })),
		activeQuests,
		completedQuests,
		week
	};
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
	if (updated.length === 0) throw new HTTPException(404, { message: 'Récompense introuvable.' });
}

export async function deleteReward(db: Db, householdId: string, rewardId: string) {
	const deleted = await db
		.update(rewards)
		.set({ deletedAt: new Date(), pinned: false })
		.where(and(eq(rewards.id, rewardId), liveReward(householdId)))
		.returning({ id: rewards.id });
	if (deleted.length === 0) throw new HTTPException(404, { message: 'Récompense introuvable.' });
}

export async function pinReward(db: Db, householdId: string, rewardId: string, pinned: boolean) {
	const target = and(eq(rewards.id, rewardId), liveReward(householdId));
	const [set] = await db.batch([
		db.update(rewards).set({ pinned }).where(target).returning({ id: rewards.id }),
		db
			.update(rewards)
			.set({ pinned: false })
			.where(
				and(
					liveReward(householdId),
					ne(rewards.id, rewardId),
					exists(db.select({ id: rewards.id }).from(rewards).where(target))
				)
			)
	]);
	if (set.length === 0) throw new HTTPException(404, { message: 'Récompense introuvable.' });
}

export async function redeemReward(
	db: Db,
	household: Household,
	member: Member,
	rewardId: string,
	seenRedemptionId: string | null
) {
	const reward = await requireReward(db, household.id, rewardId);
	const { title, icon, costPoints } = reward;
	const id = crypto.randomUUID();
	const recorded = exists(
		db.select({ id: rewardRedemptions.id }).from(rewardRedemptions).where(eq(rewardRedemptions.id, id))
	);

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
						pointsSpent: sql<number>`${costPoints}`.as('points_spent'),
						redeemedAt: sql<Date>`${Date.now()}`.as('redeemed_at')
					})
					.from(rewards)
					.innerJoin(households, eq(households.id, rewards.householdId))
					.where(
						and(
							eq(rewards.id, reward.id),
							isNull(rewards.deletedAt),
							gte(households.pointsBalance, costPoints),
							sql`${lastRedemptionId} is ${seenRedemptionId}`
						)
					)
			)
			.returning({ id: rewardRedemptions.id }),
		addPoints(db, household.id, -costPoints, recorded)
	]);
	if (inserted.length > 0) return { title, icon, points: costPoints, debited: true };

	const [latest] = await db.select({ id: lastRedemptionId }).from(rewards).where(eq(rewards.id, reward.id));
	if (!latest?.id || latest.id === seenRedemptionId)
		throw new HTTPException(409, { message: 'Pas encore assez de points dans la cagnotte.' });
	return { title, icon, points: costPoints, debited: false };
}
