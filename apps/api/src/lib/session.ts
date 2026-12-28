import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { signToken, verifyToken } from './crypto.ts';
import type { Db } from './db/index.ts';
import { households, members, passkeys, type Household, type Member } from './db/schema.ts';

const SCOPE = 'session.';
const LIFETIME_MS = 365 * 24 * 60 * 60 * 1000;
const DEV_SECRET = 'homequest-dev-only-session-secret';

const sessionPayload = z.object({
	householdId: z.string(),
	memberId: z.string().nullable(),
	passkeyId: z.string().nullable(),
	expiresAt: z.number()
});

type Session = Omit<z.output<typeof sessionPayload>, 'expiresAt'>;

export type Access = { household: Household; member: Member | null; passkeyId: string | null };

export function sessionSecret(env: { SESSION_SECRET?: string }): string {
	if (env.SESSION_SECRET) return env.SESSION_SECRET;
	if (import.meta.env.DEV) return DEV_SECRET;
	throw new Error('SESSION_SECRET is not configured');
}

export function issueSession(secret: string, session: Session): Promise<string> {
	return signToken(secret, SCOPE, { ...session, expiresAt: Date.now() + LIFETIME_MS });
}

export async function resolveAccess(db: Db, secret: string, token: string): Promise<Access | null> {
	const session = await verifyToken(secret, SCOPE, token, sessionPayload);
	if (!session || session.expiresAt < Date.now()) return null;

	const { householdId, memberId, passkeyId } = session;
	const [[household], memberRows] = await Promise.all([
		db.select().from(households).where(eq(households.id, householdId)),
		db
			.select({ member: members, passkeyId: passkeys.id })
			.from(members)
			.leftJoin(passkeys, eq(passkeys.memberId, members.id))
			.where(and(eq(members.id, memberId ?? ''), eq(members.householdId, householdId)))
	]);
	if (!household) return null;

	const row = memberRows.find((candidate) => candidate.passkeyId === passkeyId);
	if (row) return { household, member: row.member, passkeyId };

	const canPickProfile = !passkeyId && household.passphraseHash !== '';
	return canPickProfile ? { household, member: null, passkeyId: null } : null;
}
