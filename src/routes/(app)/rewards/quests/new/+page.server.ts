import { redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { quests } from '#lib/server/db/schema.ts';
import { handleForm } from '#lib/server/forms.ts';
import { requireMember } from '#lib/server/household.ts';
import { readQuestForm } from '#lib/server/rewards.ts';
import type { Actions } from './$types';

export const actions = {
	default: async ({ request, locals }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			await getDb().insert(quests).values({ ...readQuestForm(await request.formData()), householdId: household.id });
			redirect(303, '/rewards');
		})
} satisfies Actions;
