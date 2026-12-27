import { redirect } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { writeSession } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { members } from '#lib/server/db/schema.ts';
import { FormError, handleForm, readMascot } from '#lib/server/forms.ts';
import { consumeInvite, findInvite, requireInvite } from '#lib/server/invites.ts';
import { readPlatform } from '#lib/server/look.ts';
import { readMyName } from '#lib/server/onboarding.ts';
import { finishRegistration, hasPasskey, savePasskey } from '#lib/server/passkeys.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const found = await findInvite(params.token);
	if (!found) return { mascot: locals.mascot, invite: null };

	const { member, household, creator } = found;
	if (!locals.member) locals.mascot = member.mascot;
	return {
		mascot: locals.mascot,
		invite: {
			token: params.token,
			memberName: member.name,
			memberMascot: member.mascot,
			householdName: household.name,
			creatorName: creator.id === member.id ? null : creator.name,
			isNewDevice: await hasPasskey(member.id),
			connectedAs: locals.member && locals.member.id !== member.id ? locals.member.name : null
		}
	};
};

export const actions = {
	default: async (event) =>
		handleForm(async () => {
			const { params, request, locals, cookies } = event;
			const { id, member, creator } = await requireInvite(params.token);
			if (locals.member && locals.member.id !== member.id) throw new FormError(`Ce lien est pour ${member.name}.`);

			const form = await request.formData();
			const isNewDevice = await hasPasskey(member.id);
			const profile = isNewDevice ? null : { name: readMyName(form), mascot: readMascot(form) };
			const { memberId, passkey } = await finishRegistration(event, 'join', form);
			if (memberId !== member.id) throw new FormError('Vérification impossible, réessaie.');

			await consumeInvite(id);
			if (profile) await getDb().update(members).set(profile).where(eq(members.id, member.id));
			await savePasskey(member, passkey, creator.id);
			await writeSession(cookies, { householdId: member.householdId, memberId: member.id, passkeyId: passkey.id });
			redirect(303, readPlatform(request) === 'desktop' ? '/' : '/install');
		})
} satisfies Actions;
