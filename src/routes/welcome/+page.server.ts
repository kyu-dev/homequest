import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { isMascotName, mascotNames } from '#lib/brand/mascots/types.ts';
import { MAX_MEMBERS, MEMBER_COLORS } from '#lib/constants.ts';
import { isValidTimezone } from '#lib/dates.ts';
import { hashPassphrase, verifyPassphrase, writeSession } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { households, members } from '#lib/server/db/schema.ts';
import { FormError, handleForm, readText } from '#lib/server/forms.ts';
import type { Actions, PageServerLoad } from './$types';

const MIN_PASSPHRASE_LENGTH = 8;

function householdNameKey(name: string) {
	return name.normalize('NFKC').toLocaleLowerCase('fr').replace(/\s+/g, ' ');
}

export const load: PageServerLoad = ({ locals }) => {
	if (locals.household) redirect(303, locals.member ? '/' : '/welcome/profile');
};

export const actions = {
	create: async ({ request, cookies }) =>
		handleForm(async () => {
			const form = await request.formData();
			const name = readText(form, 'householdName', { label: 'Nom du foyer', max: 40 });
			const passphrase = readText(form, 'passphrase', { label: 'Mot de passe', max: 128 });
			if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
				throw new FormError(`Le mot de passe doit faire au moins ${MIN_PASSPHRASE_LENGTH} caractères.`);
			}
			const timezoneInput = String(form.get('timezone') ?? '');
			const timezone = isValidTimezone(timezoneInput) ? timezoneInput : 'UTC';

			const names = form.getAll('memberName').map((value) => String(value).trim());
			const mascots = form.getAll('memberMascot');
			const newMembers = names
				.map((memberName, index) => {
					const mascot = mascots[index];
					return { name: memberName, mascot: isMascotName(mascot) ? mascot : mascotNames[index % mascotNames.length] };
				})
				.filter((member) => member.name);
			if (newMembers.length === 0) throw new FormError('Ajoute au moins un membre.');
			if (newMembers.length > MAX_MEMBERS) throw new FormError(`${MAX_MEMBERS} membres maximum.`);
			if (newMembers.some((member) => member.name.length > 30)) throw new FormError('Prénom : 30 caractères maximum.');

			const db = getDb();
			const nameKey = householdNameKey(name);
			const existing = await db.query.households.findFirst({ where: eq(households.nameKey, nameKey) });
			if (existing) throw new FormError('Ce nom de foyer est déjà pris, choisis-en un autre.');

			const householdId = crypto.randomUUID();
			await db.batch([
				db.insert(households).values({
					id: householdId,
					name,
					nameKey,
					passphraseHash: await hashPassphrase(passphrase),
					timezone
				}),
				db.insert(members).values(
					newMembers.map((member, index) => ({
						householdId,
						name: member.name,
						mascot: member.mascot,
						color: MEMBER_COLORS[index % MEMBER_COLORS.length]
					}))
				)
			]);

			await writeSession(cookies, { householdId, memberId: null });
			redirect(303, '/welcome/profile');
		}),

	join: async ({ request, cookies }) =>
		handleForm(async () => {
			const form = await request.formData();
			const name = readText(form, 'householdName', { label: 'Nom du foyer', max: 40 });
			const passphrase = readText(form, 'passphrase', { label: 'Mot de passe', max: 128 });

			const household = await getDb().query.households.findFirst({
				where: eq(households.nameKey, householdNameKey(name))
			});
			const valid = household ? await verifyPassphrase(passphrase, household.passphraseHash) : false;
			if (!household || !valid) return fail(400, { error: 'Foyer ou mot de passe incorrect.', mode: 'join' as const });

			await writeSession(cookies, { householdId: household.id, memberId: null });
			redirect(303, '/welcome/profile');
		})
} satisfies Actions;
