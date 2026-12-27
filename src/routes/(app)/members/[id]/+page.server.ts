import { redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import { members } from '#lib/server/db/schema.ts';
import { FormError, handleForm } from '#lib/server/forms.ts';
import { assertFound, requireMember } from '#lib/server/household.ts';
import { createInvite } from '#lib/server/invites.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals, parent }) => {
	const { member } = requireMember(locals);
	if (params.id === member.id) redirect(303, '/members/access');
	const { members: householdMembers } = await parent();
	return { person: assertFound(householdMembers.find((candidate) => candidate.id === params.id)) };
};

export const actions = {
	link: async ({ params, locals }) =>
		handleForm(async () => {
			const { household, member } = requireMember(locals);
			return { token: await createInvite(household, member, params.id) };
		}),

	remove: async ({ params, locals }) =>
		handleForm(async () => {
			const { household, member } = requireMember(locals);
			if (params.id === member.id) throw new FormError('Tu ne peux pas supprimer ton propre profil.');
			await getDb()
				.delete(members)
				.where(and(eq(members.id, params.id), eq(members.householdId, household.id)));
			redirect(303, '/members');
		})
} satisfies Actions;
