import { eq } from 'drizzle-orm';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { authBaseUrl, createAuth } from '../lib/auth.ts';
import { openDb } from '../lib/db/index.ts';
import { households, members } from '../lib/db/schema.ts';
import { trustedOrigins } from '../lib/origins.ts';
import type { Access, AppEnv, HouseholdEnv, SessionEnv } from './context.ts';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function refererOrigin(referer: string | undefined): string | null {
	if (!referer) return null;
	try {
		return new URL(referer).origin;
	} catch {
		return null;
	}
}

export const csrfGuard = createMiddleware<AppEnv>(async (c, next) => {
	if (!UNSAFE_METHODS.has(c.req.method)) return next();
	if (c.req.header('Authorization')?.startsWith('Bearer ')) return next();
	if (!c.req.header('Cookie')) return next();

	const origin = c.req.header('Origin') ?? refererOrigin(c.req.header('Referer'));
	if (!origin || !trustedOrigins(authBaseUrl(c.env)).includes(origin))
		throw new HTTPException(403, { message: 'Requête refusée. Réessaie depuis l’app.' });
	await next();
});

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
