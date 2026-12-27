import { fail, redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { MEMBER_COLORS } from '#lib/constants.ts';
import { verifyPassphrase, writeSession } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { households, members, passkeys } from '#lib/server/db/schema.ts';
import { handleForm, readText } from '#lib/server/forms.ts';
import { pickAppearance } from '#lib/server/members.ts';
import { readHouseholdDraft } from '#lib/server/onboarding.ts';
import { finishAuthentication, finishRegistration } from '#lib/server/passkeys.ts';
import type { Actions, PageServerLoad } from './$types';

function householdNameKey(name: string) {
	return name.normalize('NFKC').toLocaleLowerCase('fr').replace(/\s+/g, ' ');
}

export const load: PageServerLoad = ({ locals }) => {
	if (locals.household) redirect(303, locals.member ? '/' : '/welcome/profile');
};

export const actions = {
	create: async (event) =>
		handleForm(async () => {
			const form = await event.request.formData();
			const draft = readHouseholdDraft(form);
			const { memberId, passkey } = await finishRegistration(event, 'create', form);

			const householdId = crypto.randomUUID();
			const newMembers = [{ id: memberId, name: draft.myName, mascot: draft.mascot, color: MEMBER_COLORS[0] }];
			for (const name of draft.otherNames) {
				newMembers.push({ id: crypto.randomUUID(), name, ...pickAppearance(newMembers) });
			}

			const db = getDb();
			await db.batch([
				db.insert(households).values({ id: householdId, name: draft.name, nameKey: householdId, timezone: draft.timezone }),
				db.insert(members).values(newMembers.map((member) => ({ ...member, householdId }))),
				db.insert(passkeys).values({ ...passkey, memberId })
			]);

			await writeSession(event.cookies, { householdId, memberId, passkeyId: passkey.id });
			redirect(303, '/');
		}),

	enter: async (event) =>
		handleForm(async () => {
			const { member, passkeyId } = await finishAuthentication(event, await event.request.formData());
			await writeSession(event.cookies, { householdId: member.householdId, memberId: member.id, passkeyId });
			redirect(303, '/');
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
			if (!household || !valid) return fail(400, { error: 'Foyer ou mot de passe incorrect.' });

			await writeSession(cookies, { householdId: household.id, memberId: null, passkeyId: null });
			redirect(303, '/welcome/profile');
		})
} satisfies Actions;
