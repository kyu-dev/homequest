import { eq } from 'drizzle-orm';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { createAuth } from '../lib/auth.ts';
import { openDb } from '../lib/db/index.ts';
import { households, members } from '../lib/db/schema.ts';
import type { Access, AppEnv, HouseholdEnv, SessionEnv } from './context.ts';

export const readAccess = createMiddleware<AppEnv>(async (c, next) => {
	const db = openDb(c.env.DB);
	const auth = createAuth(c.env);
	const session = await auth.api.getSession({ headers: c.req.raw.headers });

	let access: Access | null = null;
	if (session) {
		const member = await db.query.members.findFirst({ where: eq(members.userId, session.user.id) });
		const household = member
			? await db.query.households.findFirst({ where: eq(households.id, member.householdId) })
			: null;
		access = { user: session.user, household: household ?? null, member: member ?? null };
	}

	c.set('db', db);
	c.set('auth', auth);
	c.set('access', access);
	await next();
});

export const requireSession = createMiddleware<SessionEnv>(async (c, next) => {
	const access = c.get('access');
	if (!access) throw new HTTPException(401, { message: 'Reconnecte-toi pour continuer.' });
	c.set('user', access.user);
	await next();
});

export const requireHousehold = createMiddleware<HouseholdEnv>(async (c, next) => {
	const access = c.get('access');
	if (!access) throw new HTTPException(401, { message: 'Reconnecte-toi pour continuer.' });
	if (!access.household || !access.member)
		throw new HTTPException(403, { message: 'Crée ou rejoins un foyer pour continuer.' });
	c.set('household', access.household);
	c.set('member', access.member);
	await next();
});
