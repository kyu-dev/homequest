import type { Handle } from '@sveltejs/kit/hooks';
import { and, eq } from 'drizzle-orm';
import { clearSession, readSession } from '#lib/server/auth.ts';
import { getDb } from '#lib/server/db/index.ts';
import { households, members } from '#lib/server/db/schema.ts';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.household = null;
	event.locals.member = null;

	const session = await readSession(event.cookies);
	if (session) {
		const db = getDb();
		const household = await db.query.households.findFirst({
			where: eq(households.id, session.householdId)
		});

		if (household) {
			event.locals.household = household;
			if (session.memberId) {
				event.locals.member =
					(await db.query.members.findFirst({
						where: and(eq(members.id, session.memberId), eq(members.householdId, household.id))
					})) ?? null;
			}
		} else {
			clearSession(event.cookies);
		}
	}

	return resolve(event);
};
