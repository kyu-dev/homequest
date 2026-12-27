import { eq } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import { members } from '#lib/server/db/schema.ts';
import { handleForm, readMascot } from '#lib/server/forms.ts';
import { requireMember } from '#lib/server/household.ts';
import type { Actions } from './$types';

export const actions = {
	default: async ({ request, locals }) =>
		handleForm(async () => {
			const { member } = requireMember(locals);
			const mascot = readMascot(await request.formData());
			await getDb().update(members).set({ mascot }).where(eq(members.id, member.id));
			locals.mascot = mascot;
			return { changed: true };
		})
} satisfies Actions;
