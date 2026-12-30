import { eq } from 'drizzle-orm';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { authBaseUrl, createAuth } from '../lib/auth.ts';
import { openDb } from '../lib/db/index.ts';
import { households, members } from '../lib/db/schema.ts';
import { REFUSED_REQUEST } from '../lib/messages.ts';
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
		throw new HTTPException(403, { message: REFUSED_REQUEST });
	await next();
});

export const readAccess = createMiddleware<AppEnv>(async (c, next) => {
	const db = openDb(c.env.DB);
	const auth = createAuth(c.env);
	c.set('db', db);
	c.set('auth', auth);

	if (c.req.path.startsWith('/api/auth/')) {
		c.set('access', null);
		return next();
	}

	const session = await auth.api.getSession({ headers: c.req.raw.headers });
	let access: Access | null = null;
	if (session) {
		const [row] = await db
			.select({ member: members, household: households })
			.from(members)
			.leftJoin(households, eq(households.id, members.householdId))
			.where(eq(members.userId, session.user.id));
		access = { user: session.user, household: row?.household ?? null, member: row?.member ?? null };
	}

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
