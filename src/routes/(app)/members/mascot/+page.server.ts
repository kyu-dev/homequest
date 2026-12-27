import { eq } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import { members } from '#lib/server/db/schema.ts';
import { handleForm, readMascot } from '#lib/server/forms.ts';
import { requireMember } from '#lib/server/household.ts';
import { readPlatform, writeLook } from '#lib/server/look.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ request }) => ({ platform: readPlatform(request) });

export const actions = {
	default: async ({ request, locals, cookies }) =>
		handleForm(async () => {
			const { member } = requireMember(locals);
			const mascot = readMascot(await request.formData());
			await getDb().update(members).set({ mascot }).where(eq(members.id, member.id));
			writeLook({ cookies, locals }, mascot);
			return { changed: true };
		})
} satisfies Actions;
