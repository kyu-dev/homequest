import { and, asc, desc, eq, gte } from 'drizzle-orm';
import { addDays, daysBetween, startOfWeek } from '#lib/dates.ts';
import { getDb } from '#lib/server/db/index.ts';
import { quests, rewards, taskCompletions } from '#lib/server/db/schema.ts';
import { FormError, handleForm, readId } from '#lib/server/forms.ts';
import { householdToday, requireMember } from '#lib/server/household.ts';
import { advanceQuest, redeemReward, togglePinnedReward } from '#lib/server/rewards.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { household } = requireMember(locals);
	const db = getDb();
	const today = householdToday(household);
	const weekStart = startOfWeek(today);
	const [rewardRows, activeQuests, completedQuests, activeDays] = await Promise.all([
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
			.limit(10),
		db
			.selectDistinct({ day: taskCompletions.completedOn })
			.from(taskCompletions)
			.where(and(eq(taskCompletions.householdId, household.id), gte(taskCompletions.completedOn, weekStart)))
	]);
	const litDays = new Set(activeDays.map(({ day }) => day));
	return {
		rewards: rewardRows,
		activeQuests,
		completedQuests,
		week: {
			done: Array.from({ length: 7 }, (_, index) => litDays.has(addDays(weekStart, index))),
			today: daysBetween(weekStart, today)
		}
	};
};

export const actions = {
	redeem: async ({ request, locals }) =>
		handleForm(async () => {
			const { household, member } = requireMember(locals);
			const redeemed = await redeemReward(household, member, readId(await request.formData(), 'rewardId'));
			return { celebration: { kind: 'reward' as const, icon: redeemed.icon, title: redeemed.title, points: redeemed.costPoints } };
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
			return { celebration: { kind: 'quest' as const, icon: completed.icon, title: completed.title, points: completed.bonusPoints } };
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
