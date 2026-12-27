import { redirect } from '@sveltejs/kit';
import { writeSession } from '#lib/server/auth.ts';
import { FormError, handleForm, readText } from '#lib/server/forms.ts';
import { requireMember } from '#lib/server/household.ts';
import { createInvite } from '#lib/server/invites.ts';
import { finishRegistration, reviewDevice, savePasskey } from '#lib/server/passkeys.ts';
import type { Actions } from './$types';

const MAX_CREDENTIAL_ID_LENGTH = 1400;

function review(request: Request, locals: App.Locals, verdict: 'trust' | 'evict') {
	return handleForm(async () => {
		const { member } = requireMember(locals);
		const deviceId = readText(await request.formData(), 'deviceId', { label: 'Appareil', max: MAX_CREDENTIAL_ID_LENGTH });
		await reviewDevice(member.id, locals.passkeyId, deviceId, verdict);
		return { reviewed: verdict };
	});
}

export const actions = {
	protect: async (event) =>
		handleForm(async () => {
			const { household, member } = requireMember(event.locals);
			if (event.locals.passkeyId) redirect(303, '/members/access');
			const { memberId, passkey } = await finishRegistration(event, 'protect', await event.request.formData());
			if (memberId !== member.id) throw new FormError('Vérification impossible, réessaie.');
			await savePasskey(member, passkey);
			await writeSession(event.cookies, { householdId: household.id, memberId: member.id, passkeyId: passkey.id });
			redirect(303, '/members/access');
		}),

	link: async ({ locals }) =>
		handleForm(async () => {
			const { household, member } = requireMember(locals);
			return { token: await createInvite(household, member, member.id) };
		}),

	trust: ({ request, locals }) => review(request, locals, 'trust'),
	evict: ({ request, locals }) => review(request, locals, 'evict')
} satisfies Actions;
