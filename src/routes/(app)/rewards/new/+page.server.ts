import { redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { rewards } from '#lib/server/db/schema.ts';
import { handleForm } from '#lib/server/forms.ts';
import { requireMember } from '#lib/server/household.ts';
import { readRewardForm } from '#lib/server/rewards.ts';
import type { Actions } from './$types';

export const actions = {
	default: async ({ request, locals }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			await getDb().insert(rewards).values({ ...readRewardForm(await request.formData()), householdId: household.id });
			redirect(303, '/rewards');
		})
} satisfies Actions;
