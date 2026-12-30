import { and, asc, eq, sql } from 'drizzle-orm';
import {
	effectiveStreak,
	MAX_MEMBERS,
	pickAppearance,
	todayIn,
	type HouseholdInput,
	type MascotName,
	type ProfileInput
} from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { isUniqueViolation } from '../../lib/db/errors.ts';
import { households, members, type Household, type Member } from '../../lib/db/schema.ts';
import { ALREADY_IN_HOUSEHOLD } from '../../lib/messages.ts';
import type { AccessUser } from '../../middleware/context.ts';

export async function createHousehold(db: Db, user: AccessUser, input: HouseholdInput) {
	const existing = await db.query.members.findFirst({ where: eq(members.userId, user.id) });
	if (existing) throw new HTTPException(409, { message: ALREADY_IN_HOUSEHOLD });

	const householdId = crypto.randomUUID();
	const creator = { id: crypto.randomUUID(), name: user.name, mascot: input.mascot, color: pickAppearance([]).color };
	const people = [creator];
	for (const name of input.otherNames) people.push({ id: crypto.randomUUID(), name, ...pickAppearance(people) });

	try {
		await db.batch([
			db
				.insert(households)
				.values({ id: householdId, name: input.name, nameKey: householdId, timezone: input.timezone }),
			db.insert(members).values(
				people.map((person, index) => ({
					...person,
					householdId,
					userId: index === 0 ? user.id : null
				}))
			)
		]);
	} catch (error) {
		if (isUniqueViolation(error)) throw new HTTPException(409, { message: ALREADY_IN_HOUSEHOLD });
		throw error;
	}
	return { id: householdId };
}

export async function readHousehold(db: Db, household: Household, member: Member) {
	const today = todayIn(household.timezone);
	const householdMembers = await db
		.select({
			id: members.id,
			name: members.name,
			mascot: members.mascot,
			color: members.color,
			hasAccount: sql<number>`count(${members.userId})`.mapWith(Boolean)
		})
		.from(members)
		.where(eq(members.householdId, household.id))
		.groupBy(members.id)
		.orderBy(asc(members.createdAt), sql`${members}.rowid`);

	return {
		household: {
			name: household.name,
			timezone: household.timezone,
			pointsBalance: household.pointsBalance,
			questPace: household.questPace,
			streak: effectiveStreak({ count: household.streakCount, lastDay: household.lastActivityDate }, today)
		},
		today,
		member: { id: member.id, name: member.name, mascot: member.mascot, color: member.color },
		members: householdMembers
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
	const id = crypto.randomUUID();
	const appearance = pickAppearance(current);
	const inserted = await db
		.insert(members)
		.select(
			db
				.select({
					id: sql<string>`${id}`.as('id'),
					householdId: sql<string>`${householdId}`.as('household_id'),
					name: sql<string>`${name}`.as('name'),
					mascot: sql<string>`${appearance.mascot}`.as('mascot'),
					avatarEmoji: sql<string>`${''}`.as('avatar_emoji'),
					color: sql<string>`${appearance.color}`.as('color'),
					userId: sql<null>`null`.as('user_id'),
					createdAt: sql<number>`${Date.now()}`.as('created_at')
				})
				.from(households)
				.where(
					and(
						eq(households.id, householdId),
						sql`(select count(*) from ${members} where ${members.householdId} = ${householdId}) < ${MAX_MEMBERS}`
					)
				)
		)
		.returning({ id: members.id });
	if (inserted.length === 0) throw new HTTPException(409, { message: `${MAX_MEMBERS} membres maximum.` });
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
