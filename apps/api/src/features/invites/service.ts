import { and, eq, exists, gt, isNull } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { HTTPException } from 'hono/http-exception';
import type { AcceptInviteInput, JoinProfileInput } from '@homequest/domain';
import { randomToken, sha256 } from '../../lib/crypto.ts';
import type { Db } from '../../lib/db/index.ts';
import { households, invites, members, type Household, type Member } from '../../lib/db/schema.ts';
import type { Access, AccessUser } from '../../middleware/context.ts';

const HOUR_MS = 60 * 60 * 1000;
const INVITE_MS = 7 * 24 * HOUR_MS;

export async function createInvite(db: Db, household: Household, creator: Member, memberId: string) {
	const member = await db.query.members.findFirst({
		where: and(eq(members.id, memberId), eq(members.householdId, household.id))
	});
	if (!member) throw new HTTPException(404, { message: 'Membre introuvable.' });
	if (member.userId)
		throw new HTTPException(409, { message: 'Ce membre a déjà un compte. Il peut se connecter avec son e-mail.' });

	const token = randomToken();
	await db.batch([
		db.delete(invites).where(eq(invites.memberId, member.id)),
		db.insert(invites).values({
			memberId: member.id,
			createdByMemberId: creator.id,
			tokenHash: await sha256(token),
			expiresAt: new Date(Date.now() + INVITE_MS)
		})
	]);
	return { token };
}

async function findInvite(db: Db, token: string) {
	const creators = alias(members, 'creators');
	const [found] = await db
		.select({ id: invites.id, member: members, household: households, creator: creators })
		.from(invites)
		.innerJoin(members, eq(members.id, invites.memberId))
		.innerJoin(households, eq(households.id, members.householdId))
		.innerJoin(creators, eq(creators.id, invites.createdByMemberId))
		.where(and(eq(invites.tokenHash, await sha256(token)), gt(invites.expiresAt, new Date())));
	return found;
}

export async function describeInvite(db: Db, token: string, access: Access | null) {
	const found = await findInvite(db, token);
	if (!found) return null;

	const { member, household, creator } = found;
	return {
		memberName: member.name,
		memberMascot: member.mascot,
		householdName: household.name,
		creatorName: creator.id === member.id ? null : creator.name,
		isClaimed: member.userId !== null,
		alreadyYours: access?.member?.id === member.id,
		connectedAs: access?.member && access.member.id !== member.id ? access.member.name : null
	};
}

function isUniqueViolation(error: unknown): boolean {
	return error instanceof Error && /unique constraint failed/i.test(error.message);
}

export async function acceptInvite(db: Db, user: AccessUser, token: string, input: AcceptInviteInput) {
	const found = await findInvite(db, token);
	if (!found) throw new HTTPException(404, { message: 'Ce lien ne marche plus. Demandes-en un nouveau.' });

	const existing = await db.query.members.findFirst({ where: eq(members.userId, user.id) });
	if (existing) throw new HTTPException(409, { message: 'Tu es déjà dans un foyer.' });

	const { id, member } = found;
	if (member.userId) throw new HTTPException(409, { message: `Ce lien est pour ${member.name}.` });

	const profile: JoinProfileInput = input.profile ?? { name: member.name, mascot: member.mascot };
	const inviteStillThere = exists(db.select({ id: invites.id }).from(invites).where(eq(invites.id, id)));
	const linkedToMe = exists(
		db
			.select({ id: members.id })
			.from(members)
			.where(and(eq(members.id, member.id), eq(members.userId, user.id)))
	);

	let linked: { id: string }[];
	try {
		[linked] = await db.batch([
			db
				.update(members)
				.set({ userId: user.id, name: profile.name, mascot: profile.mascot })
				.where(and(eq(members.id, member.id), isNull(members.userId), inviteStillThere))
				.returning({ id: members.id }),
			db
				.delete(invites)
				.where(and(eq(invites.id, id), linkedToMe))
				.returning({ id: invites.id })
		]);
	} catch (error) {
		if (isUniqueViolation(error)) throw new HTTPException(409, { message: 'Tu es déjà dans un foyer.' });
		throw error;
	}
	if (linked.length === 0)
		throw new HTTPException(409, { message: 'Ce lien vient de servir. Demandes-en un nouveau.' });
	return { householdId: member.householdId, memberId: member.id };
}
