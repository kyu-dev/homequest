import type { Handle } from '@sveltejs/kit/hooks';
import { clearSession, readSession } from '#lib/server/auth.ts';
import { resolveIdentity } from '#lib/server/identity.ts';
import { readLook } from '#lib/server/look.ts';

export const handle: Handle = async ({ event, resolve }) => {
	const session = await readSession(event.cookies);
	const identity = session && (await resolveIdentity(session));
	if (session && !identity) clearSession(event.cookies);

	event.locals.household = identity?.household ?? null;
	event.locals.member = identity?.member ?? null;
	event.locals.passkeyId = identity?.member ? (session?.passkeyId ?? null) : null;
	event.locals.mascot = readLook(event.cookies, event.locals.member);

	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%homequest.mascot%', event.locals.mascot)
	});
};
