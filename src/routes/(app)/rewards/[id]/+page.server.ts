import { redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import { rewards } from '#lib/server/db/schema.ts';
import { FormError, handleForm } from '#lib/server/forms.ts';
import { assertFound, requireMember } from '#lib/server/household.ts';
import { findReward, readRewardForm } from '#lib/server/rewards.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const { household } = requireMember(locals);
	return { reward: assertFound(await findReward(household.id, params.id)) };
};

async function requireReward(locals: App.Locals, rewardId: string) {
	const { household } = requireMember(locals);
	const reward = await findReward(household.id, rewardId);
	if (!reward) throw new FormError('Récompense introuvable.');
	return reward;
}

export const actions = {
	update: async ({ request, locals, params }) =>
		handleForm(async () => {
			const reward = await requireReward(locals, params.id);
			await getDb().update(rewards).set(readRewardForm(await request.formData())).where(eq(rewards.id, reward.id));
			redirect(303, '/rewards');
		}),

	delete: async ({ locals, params }) =>
		handleForm(async () => {
			const reward = await requireReward(locals, params.id);
			await getDb().delete(rewards).where(eq(rewards.id, reward.id));
			redirect(303, '/rewards');
		})
} satisfies Actions;
