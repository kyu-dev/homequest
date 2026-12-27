import { and, asc, desc, eq } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import { quests, rewards } from '#lib/server/db/schema.ts';
import { FormError, handleForm, readId } from '#lib/server/forms.ts';
import { requireMember } from '#lib/server/household.ts';
import { advanceQuest, redeemReward, togglePinnedReward } from '#lib/server/rewards.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { household } = requireMember(locals);
	const db = getDb();
	const [rewardRows, activeQuests, completedQuests] = await Promise.all([
		db.select().from(rewards).where(eq(rewards.householdId, household.id)).orderBy(desc(rewards.pinned), asc(rewards.costPoints)),
		db
			.select()
			.from(quests)
			.where(and(eq(quests.householdId, household.id), eq(quests.status, 'active')))
			.orderBy(asc(quests.createdAt)),
		db
			.select()
			.from(quests)
			.where(and(eq(quests.householdId, household.id), eq(quests.status, 'completed')))
			.orderBy(desc(quests.completedAt))
			.limit(10)
	]);
	return { rewards: rewardRows, activeQuests, completedQuests };
};

export const actions = {
	redeem: async ({ request, locals }) =>
		handleForm(async () => {
			const { household, member } = requireMember(locals);
			const redeemed = await redeemReward(household, member, readId(await request.formData(), 'rewardId'));
			return { celebration: { emoji: redeemed.iconEmoji, title: 'Récompense débloquée !', subtitle: redeemed.title } };
		}),

	togglePin: async ({ request, locals }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			await togglePinnedReward(household.id, readId(await request.formData(), 'rewardId'));
		}),

	advanceQuest: async ({ request, locals }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			const { completed } = await advanceQuest(household.id, readId(await request.formData(), 'questId'));
			if (!completed) return {};
			return { celebration: { emoji: '🏆', title: 'Quête réussie !', subtitle: `${completed.title} · +${completed.bonusPoints} ✨` } };
		}),

	deleteQuest: async ({ request, locals }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			const questId = readId(await request.formData(), 'questId');
			const deleted = await getDb()
				.delete(quests)
				.where(and(eq(quests.id, questId), eq(quests.householdId, household.id)))
				.returning({ id: quests.id });
			if (deleted.length === 0) throw new FormError('Quête introuvable.');
		})
} satisfies Actions;
