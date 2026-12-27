import { and, eq } from 'drizzle-orm';
import type { Session } from './auth';
import { getDb } from './db';
import { households, members, passkeys, type Household, type Member } from './db/schema';

type Identity = { household: Household; member: Member | null };

export async function resolveIdentity({ householdId, memberId, passkeyId }: Session): Promise<Identity | null> {
	const db = getDb();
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
	if (row) return { household, member: row.member };

	const canPickProfile = !passkeyId && household.passphraseHash !== '';
	return canPickProfile ? { household, member: null } : null;
}
