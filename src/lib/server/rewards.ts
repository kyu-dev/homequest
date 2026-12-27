import { and, eq, gte, lt, ne, sql } from 'drizzle-orm';
import { getDb } from './db';
import { households, quests, rewardRedemptions, rewards, type Household, type Member } from './db/schema';
import { FormError, readIcon, readInt, readText } from './forms';
import { addPoints } from './household';

export function readRewardForm(form: FormData) {
	return {
		title: readText(form, 'title', { label: 'Titre', max: 60 }),
		description: readText(form, 'description', { label: 'Description', max: 200, optional: true }),
		icon: readIcon(form, 'icon', 'gift'),
		costPoints: readInt(form, 'costPoints', { label: 'Coût', min: 1, max: 100_000 })
	};
}

export function readQuestForm(form: FormData) {
	return {
		title: readText(form, 'title', { label: 'Titre', max: 60 }),
		description: readText(form, 'description', { label: 'Description', max: 200, optional: true }),
		icon: readIcon(form, 'icon', 'trophy'),
		targetCount: readInt(form, 'targetCount', { label: 'Objectif', min: 1, max: 1000 }),
		bonusPoints: readInt(form, 'bonusPoints', { label: 'Bonus', min: 0, max: 10_000 })
	};
}

export async function findReward(householdId: string, rewardId: string) {
	return getDb().query.rewards.findFirst({
		where: and(eq(rewards.id, rewardId), eq(rewards.householdId, householdId))
	});
}

export async function redeemReward(household: Household, member: Member, rewardId: string) {
	const reward = await findReward(household.id, rewardId);
	if (!reward) throw new FormError('Récompense introuvable.');

	const db = getDb();
	const debited = await db
		.update(households)
		.set({ pointsBalance: sql`${households.pointsBalance} - ${reward.costPoints}` })
		.where(and(eq(households.id, household.id), gte(households.pointsBalance, reward.costPoints)))
		.returning({ id: households.id });
	if (debited.length === 0) throw new FormError('Pas encore assez de points dans la cagnotte.');

	await db.insert(rewardRedemptions).values({
		householdId: household.id,
		rewardId: reward.id,
		memberId: member.id,
		pointsSpent: reward.costPoints
	});
	return { title: reward.title, icon: reward.icon, costPoints: reward.costPoints };
}

export async function togglePinnedReward(householdId: string, rewardId: string) {
	const reward = await findReward(householdId, rewardId);
	if (!reward) throw new FormError('Récompense introuvable.');

	const db = getDb();
	await db.batch([
		db
			.update(rewards)
			.set({ pinned: false })
			.where(and(eq(rewards.householdId, householdId), ne(rewards.id, reward.id))),
		db.update(rewards).set({ pinned: !reward.pinned }).where(eq(rewards.id, reward.id))
	]);
}

export async function advanceQuest(householdId: string, questId: string) {
	const db = getDb();
	const [quest] = await db
		.update(quests)
		.set({ currentCount: sql`${quests.currentCount} + 1` })
		.where(
			and(
				eq(quests.id, questId),
				eq(quests.householdId, householdId),
				eq(quests.status, 'active'),
				lt(quests.currentCount, quests.targetCount)
			)
		)
		.returning();
	if (!quest) throw new FormError('Cette quête est déjà terminée.');
	if (quest.currentCount < quest.targetCount) return { completed: null };

	const [completed] = await db
		.update(quests)
		.set({ status: 'completed', completedAt: new Date() })
		.where(and(eq(quests.id, quest.id), eq(quests.status, 'active')))
		.returning();
	if (!completed) return { completed: null };

	await addPoints(householdId, completed.bonusPoints);
	return { completed: { title: completed.title, icon: completed.icon, bonusPoints: completed.bonusPoints } };
}
