import { and, asc, eq, sql } from 'drizzle-orm';
import {
	effectiveStreak,
	MAX_MEMBERS,
	pickAppearance,
	todayIn,
	type MascotName,
	type ProfileInput
} from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { members, passkeys, type Household, type Member } from '../../lib/db/schema.ts';

export async function readHousehold(db: Db, household: Household, member: Member, passkeyId: string | null) {
	const today = todayIn(household.timezone);
	const householdMembers = await db
		.select({
			id: members.id,
			name: members.name,
			mascot: members.mascot,
			color: members.color,
			hasPasskey: sql<number>`count(${passkeys.id})`.mapWith(Boolean)
		})
		.from(members)
		.leftJoin(passkeys, eq(passkeys.memberId, members.id))
		.where(eq(members.householdId, household.id))
		.groupBy(members.id)
		.orderBy(asc(members.createdAt), sql`${members}.rowid`);

	return {
		household: {
			name: household.name,
			timezone: household.timezone,
			pointsBalance: household.pointsBalance,
			streak: effectiveStreak({ count: household.streakCount, lastDay: household.lastActivityDate }, today),
			hasPassphrase: household.passphraseHash !== ''
		},
		today,
		member: { id: member.id, name: member.name, mascot: member.mascot, color: member.color },
		members: householdMembers,
		isProtected: passkeyId !== null
	};
}

export async function updateProfile(db: Db, memberId: string, profile: ProfileInput) {
	await db.update(members).set(profile).where(eq(members.id, memberId));
}

export async function changeMascot(db: Db, memberId: string, mascot: MascotName) {
	await db.update(members).set({ mascot }).where(eq(members.id, memberId));
}

export async function addMember(db: Db, householdId: string, name: string) {
	const current = await db.select().from(members).where(eq(members.householdId, householdId));
	if (current.length >= MAX_MEMBERS) throw new HTTPException(409, { message: `${MAX_MEMBERS} membres maximum.` });
	const id = crypto.randomUUID();
	await db.insert(members).values({ id, householdId, name, ...pickAppearance(current) });
	return { id };
}

export async function removeMember(db: Db, householdId: string, currentMemberId: string, memberId: string) {
	if (memberId === currentMemberId)
		throw new HTTPException(409, { message: 'Tu ne peux pas supprimer ton propre profil.' });
	const removed = await db
		.delete(members)
		.where(and(eq(members.id, memberId), eq(members.householdId, householdId)))
		.returning({ id: members.id });
	if (removed.length === 0) throw new HTTPException(404, { message: 'Membre introuvable.' });
}
