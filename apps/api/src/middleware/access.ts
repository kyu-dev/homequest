import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { openDb } from '../lib/db/index.ts';
import { resolveAccess, sessionSecret } from '../lib/session.ts';
import type { AppEnv, HouseholdEnv, MemberEnv } from './context.ts';

export const readAccess = createMiddleware<AppEnv>(async (c, next) => {
	const db = openDb(c.env.DB);
	const token = c.req.header('Authorization')?.match(/^Bearer (.+)$/)?.[1];
	c.set('db', db);
	c.set('access', token ? await resolveAccess(db, sessionSecret(c.env), token) : null);
	await next();
});

export const requireHousehold = createMiddleware<HouseholdEnv>(async (c, next) => {
	const access = c.get('access');
	if (!access) throw new HTTPException(401, { message: 'Reconnecte-toi pour continuer.' });
	c.set('household', access.household);
	await next();
});

export const requireMember = createMiddleware<MemberEnv>(async (c, next) => {
	const access = c.get('access');
	if (!access) throw new HTTPException(401, { message: 'Reconnecte-toi pour continuer.' });
	if (!access.member) throw new HTTPException(403, { message: 'Choisis ton profil.' });
	c.set('household', access.household);
	c.set('member', access.member);
	c.set('passkeyId', access.passkeyId);
	await next();
});
