import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer } from 'better-auth/plugins';
import type { Bindings } from './bindings.ts';
import { openDb } from './db/index.ts';
import { account, session, user, verification } from './db/schema.ts';
import { trustedOrigins } from './origins.ts';

const DEV_SECRET = 'homequest-dev-only-better-auth-secret';
const DEV_URL = 'http://localhost:8787';
const YEAR_SECONDS = 365 * 24 * 60 * 60;

export function authSecret(env: { BETTER_AUTH_SECRET?: string }): string {
	if (env.BETTER_AUTH_SECRET) return env.BETTER_AUTH_SECRET;
	if (import.meta.env.DEV) return DEV_SECRET;
	throw new Error('BETTER_AUTH_SECRET is not configured');
}

export function authBaseUrl(env: { BETTER_AUTH_URL?: string }): string {
	return env.BETTER_AUTH_URL || DEV_URL;
}

export function createAuth(env: Bindings) {
	const baseURL = authBaseUrl(env);
	return betterAuth({
		appName: 'HomeQuest',
		baseURL,
		secret: authSecret(env),
		database: drizzleAdapter(openDb(env.DB), {
			provider: 'sqlite',
			schema: { user, session, account, verification },
			transaction: false
		}),
		emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
		session: { expiresIn: YEAR_SECONDS, updateAge: 24 * 60 * 60 },
		// shortcut: rate-limit counters live in per-isolate memory, which is enough for this load.
		rateLimit: { enabled: true },
		advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
		plugins: [bearer()],
		trustedOrigins: trustedOrigins(baseURL)
	});
}

export type Auth = ReturnType<typeof createAuth>;
