import { redirect } from '@sveltejs/kit';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { clearSession, writeSession } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { members, passkeys } from '#lib/server/db/schema.ts';
import { FormError, handleForm, readId } from '#lib/server/forms.ts';
import { requireHousehold } from '#lib/server/household.ts';
import type { Actions, PageServerLoad } from './$types';

function selectOpenMembers(householdId: string) {
	return getDb()
		.select({ id: members.id, name: members.name, mascot: members.mascot })
		.from(members)
		.leftJoin(passkeys, eq(passkeys.memberId, members.id))
		.where(and(eq(members.householdId, householdId), isNull(passkeys.id)))
		.orderBy(asc(members.createdAt));
}

export const load: PageServerLoad = async ({ locals }) => {
	const household = requireHousehold(locals);
	if (locals.member) redirect(303, '/');
	return { householdName: household.name, members: await selectOpenMembers(household.id) };
};

export const actions = {
	select: async ({ request, locals, cookies }) =>
		handleForm(async () => {
			const household = requireHousehold(locals);
			if (locals.member) redirect(303, '/');
			const memberId = readId(await request.formData(), 'memberId');
			const member = (await selectOpenMembers(household.id)).find((candidate) => candidate.id === memberId);
			if (!member) throw new FormError('Ce compte est protégé. Entre avec ton propre accès.');
			await writeSession(cookies, { householdId: household.id, memberId: member.id, passkeyId: null });
			redirect(303, '/');
		}),

	logout: async ({ cookies }) => {
		clearSession(cookies);
		redirect(303, '/welcome');
	}
} satisfies Actions;
