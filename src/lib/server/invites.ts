import { and, eq, gt } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { toBase64Url } from './auth';
import { getDb } from './db';
import { households, invites, members, type Household, type Member } from './db/schema';
import { FormError } from './forms';
import { hasPasskey } from './passkeys';

const FIRST_INVITE_MS = 7 * 24 * 60 * 60 * 1000;
const NEW_DEVICE_INVITE_MS = 60 * 60 * 1000;

const encoder = new TextEncoder();

async function hashToken(token: string): Promise<string> {
	return toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token))));
}

export async function createInvite(household: Household, creator: Member, memberId: string): Promise<string> {
	const db = getDb();
	const member = await db.query.members.findFirst({
		where: and(eq(members.id, memberId), eq(members.householdId, household.id))
	});
	if (!member) throw new FormError('Membre introuvable.');

	const token = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
	const lifetime = (await hasPasskey(member.id)) ? NEW_DEVICE_INVITE_MS : FIRST_INVITE_MS;
	await db.batch([
		db.delete(invites).where(eq(invites.memberId, member.id)),
		db.insert(invites).values({
			memberId: member.id,
			createdByMemberId: creator.id,
			tokenHash: await hashToken(token),
			expiresAt: new Date(Date.now() + lifetime)
		})
	]);
	return token;
}

export async function findInvite(token: string) {
	const creators = alias(members, 'creators');
	const [found] = await getDb()
		.select({ id: invites.id, member: members, household: households, creator: creators })
		.from(invites)
		.innerJoin(members, eq(members.id, invites.memberId))
		.innerJoin(households, eq(households.id, members.householdId))
		.innerJoin(creators, eq(creators.id, invites.createdByMemberId))
		.where(and(eq(invites.tokenHash, await hashToken(token)), gt(invites.expiresAt, new Date())));
	return found ?? null;
}

export async function requireInvite(token: string) {
	const invite = await findInvite(token);
	if (!invite) throw new FormError('Ce lien ne marche plus. Demandes-en un nouveau.');
	return invite;
}

export async function consumeInvite(inviteId: string) {
	const consumed = await getDb().delete(invites).where(eq(invites.id, inviteId)).returning({ id: invites.id });
	if (consumed.length === 0) throw new FormError('Ce lien vient de servir. Demandes-en un nouveau.');
}
