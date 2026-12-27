import { redirect } from '@sveltejs/kit';
import { and, asc, eq } from 'drizzle-orm';
import { clearSession, writeSession } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { members } from '#lib/server/db/schema.ts';
import { FormError, handleForm, readId } from '#lib/server/forms.ts';
import { requireHousehold } from '#lib/server/household.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const household = requireHousehold(locals);
	if (locals.member) redirect(303, '/');
	const householdMembers = await getDb()
		.select()
		.from(members)
		.where(eq(members.householdId, household.id))
		.orderBy(asc(members.createdAt));
	return { householdName: household.name, members: householdMembers };
};

export const actions = {
	select: async ({ request, locals, cookies }) =>
		handleForm(async () => {
			const household = requireHousehold(locals);
			if (locals.member) redirect(303, '/');
			const memberId = readId(await request.formData(), 'memberId');
			const member = await getDb().query.members.findFirst({
				where: and(eq(members.id, memberId), eq(members.householdId, household.id))
			});
			if (!member) throw new FormError('Profil introuvable.');
			await writeSession(cookies, { householdId: household.id, memberId: member.id });
			redirect(303, '/');
		}),

	logout: async ({ cookies }) => {
		clearSession(cookies);
		redirect(303, '/welcome');
	}
} satisfies Actions;
