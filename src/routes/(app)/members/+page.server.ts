import { redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { MAX_MEMBERS, MEMBER_COLORS } from '#lib/constants.ts';
import { clearSession } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { members } from '#lib/server/db/schema.ts';
import { FormError, handleForm, readText } from '#lib/server/forms.ts';
import { requireMember } from '#lib/server/household.ts';
import { pickAppearance } from '#lib/server/members.ts';
import type { Actions } from './$types';

function readColor(form: FormData) {
	const color = String(form.get('color') ?? '');
	if (!MEMBER_COLORS.includes(color)) throw new FormError('Couleur invalide.');
	return color;
}

export const actions = {
	updateMe: async ({ request, locals }) =>
		handleForm(async () => {
			const { member } = requireMember(locals);
			const form = await request.formData();
			await getDb()
				.update(members)
				.set({ name: readText(form, 'name', { label: 'Prénom', max: 30 }), color: readColor(form) })
				.where(eq(members.id, member.id));
			return { success: 'Profil mis à jour.' };
		}),

	add: async ({ request, locals }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			const name = readText(await request.formData(), 'name', { label: 'Prénom', max: 30 });
			const db = getDb();
			const current = await db.select().from(members).where(eq(members.householdId, household.id));
			if (current.length >= MAX_MEMBERS) throw new FormError(`${MAX_MEMBERS} membres maximum.`);
			const id = crypto.randomUUID();
			await db.insert(members).values({ id, householdId: household.id, name, ...pickAppearance(current) });
			redirect(303, `/members/${id}`);
		}),

	logout: async ({ cookies }) => {
		clearSession(cookies);
		redirect(303, '/welcome');
	}
} satisfies Actions;
