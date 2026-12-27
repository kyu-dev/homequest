import { redirect } from '@sveltejs/kit';
import { and, count, eq } from 'drizzle-orm';
import { MAX_MEMBERS, MEMBER_COLORS } from '#lib/constants.ts';
import { clearSession, writeSession } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { members } from '#lib/server/db/schema.ts';
import { FormError, handleForm, readId, readMascot, readText } from '#lib/server/forms.ts';
import { requireMember } from '#lib/server/household.ts';
import { clearLook, writeLook } from '#lib/server/look.ts';
import type { Actions } from './$types';

function readColor(form: FormData) {
	const color = String(form.get('color') ?? '');
	if (!MEMBER_COLORS.includes(color)) throw new FormError('Couleur invalide.');
	return color;
}

async function findMember(householdId: string, memberId: string) {
	const member = await getDb().query.members.findFirst({
		where: and(eq(members.id, memberId), eq(members.householdId, householdId))
	});
	if (!member) throw new FormError('Membre introuvable.');
	return member;
}

export const actions = {
	switch: async ({ request, locals, cookies }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			const member = await findMember(household.id, readId(await request.formData(), 'memberId'));
			await writeSession(cookies, { householdId: household.id, memberId: member.id });
			writeLook({ cookies, locals }, member.mascot);
			redirect(303, '/');
		}),

	add: async ({ request, locals }) =>
		handleForm(async () => {
			const { household } = requireMember(locals);
			const form = await request.formData();
			const db = getDb();
			const [{ total }] = await db.select({ total: count() }).from(members).where(eq(members.householdId, household.id));
			if (total >= MAX_MEMBERS) throw new FormError(`${MAX_MEMBERS} membres maximum.`);
			await db.insert(members).values({
				householdId: household.id,
				name: readText(form, 'name', { label: 'Prénom', max: 30 }),
				mascot: readMascot(form),
				color: readColor(form)
			});
			return { success: 'Membre ajouté !' };
		}),

	update: async ({ request, locals, cookies }) =>
		handleForm(async () => {
			const { household, member: activeMember } = requireMember(locals);
			const form = await request.formData();
			const member = await findMember(household.id, readId(form, 'memberId'));
			const mascot = readMascot(form);
			await getDb()
				.update(members)
				.set({
					name: readText(form, 'name', { label: 'Prénom', max: 30 }),
					mascot,
					color: readColor(form)
				})
				.where(eq(members.id, member.id));
			if (member.id === activeMember.id && mascot !== member.mascot) writeLook({ cookies, locals }, mascot);
			return { success: 'Profil mis à jour.' };
		}),

	remove: async ({ request, locals }) =>
		handleForm(async () => {
			const { household, member: activeMember } = requireMember(locals);
			const member = await findMember(household.id, readId(await request.formData(), 'memberId'));
			if (member.id === activeMember.id) throw new FormError('Tu ne peux pas supprimer ton propre profil actif.');
			await getDb().delete(members).where(eq(members.id, member.id));
			return { success: 'Membre supprimé.' };
		}),

	logout: async ({ cookies }) => {
		clearSession(cookies);
		clearLook(cookies);
		redirect(303, '/welcome');
	}
} satisfies Actions;
