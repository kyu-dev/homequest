import { redirect } from '@sveltejs/kit';
import { and, asc, eq } from 'drizzle-orm';
import { clearSession, writeSession } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { members } from '#lib/server/db/schema.ts';
import { FormError, handleForm, readId } from '#lib/server/forms.ts';
import { requireHousehold } from '#lib/server/household.ts';
import { clearLook, hasLook, writeLook } from '#lib/server/look.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const household = requireHousehold(locals);
	const householdMembers = await getDb()
		.select()
		.from(members)
		.where(eq(members.householdId, household.id))
		.orderBy(asc(members.createdAt));
	return { householdName: household.name, members: householdMembers, activeMemberId: locals.member?.id ?? null };
};

export const actions = {
	select: async ({ request, locals, cookies }) =>
		handleForm(async () => {
			const household = requireHousehold(locals);
			const memberId = readId(await request.formData(), 'memberId');
			const member = await getDb().query.members.findFirst({
				where: and(eq(members.id, memberId), eq(members.householdId, household.id))
			});
			if (!member) throw new FormError('Profil introuvable.');
			await writeSession(cookies, { householdId: household.id, memberId: member.id });
			if (!hasLook(cookies)) writeLook({ cookies, locals }, member.mascot);
			redirect(303, '/');
		}),

	logout: async ({ cookies }) => {
		clearSession(cookies);
		clearLook(cookies);
		redirect(303, '/welcome');
	}
} satisfies Actions;
