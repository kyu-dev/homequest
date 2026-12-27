import { json } from '@sveltejs/kit';
import { FormError } from '#lib/server/forms.ts';
import { requireMember } from '#lib/server/household.ts';
import { requireInvite } from '#lib/server/invites.ts';
import { readHouseholdDraft, readMyName } from '#lib/server/onboarding.ts';
import { startAuthentication, startRegistration } from '#lib/server/passkeys.ts';
import type { RequestEvent, RequestHandler } from './$types';

async function startCeremony(event: RequestEvent, form: FormData) {
	switch (form.get('purpose')) {
		case 'enter':
			return startAuthentication(event);
		case 'create': {
			const draft = readHouseholdDraft(form);
			return startRegistration(event, 'create', {
				memberId: crypto.randomUUID(),
				memberName: draft.myName,
				householdName: draft.name
			});
		}
		case 'join': {
			const { member, household } = await requireInvite(String(form.get('token') ?? ''));
			return startRegistration(event, 'join', {
				memberId: member.id,
				memberName: form.has('myName') ? readMyName(form) : member.name,
				householdName: household.name
			});
		}
		case 'protect': {
			const { member, household } = requireMember(event.locals);
			return startRegistration(event, 'protect', { memberId: member.id, memberName: member.name, householdName: household.name });
		}
		default:
			throw new FormError('Demande invalide.');
	}
}

export const POST: RequestHandler = async (event) => {
	try {
		return json({ options: await startCeremony(event, await event.request.formData()) });
	} catch (error) {
		if (error instanceof FormError) return json({ error: error.message }, { status: 400 });
		throw error;
	}
};
