import { redirect } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.ts';
import { tasks } from '#lib/server/db/schema.ts';
import { handleForm } from '#lib/server/forms.ts';
import { householdToday, requireMember } from '#lib/server/household.ts';
import { readTaskForm } from '#lib/server/tasks.ts';
import type { Actions } from './$types';

export const actions = {
	default: async ({ request, locals }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			const values = readTaskForm(await request.formData(), householdToday(household));
			await getDb().insert(tasks).values({ ...values, householdId: household.id });
			redirect(303, '/tasks');
		})
} satisfies Actions;
