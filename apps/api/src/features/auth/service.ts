import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse
} from '@simplewebauthn/server';
import { and, asc, eq, gt, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { HTTPException } from 'hono/http-exception';
import {
	pickAppearance,
	type AuthenticationInput,
	type HouseholdInput,
	type JoinProfileInput,
	type PasskeyPurpose,
	type PasskeyRequest,
	type RegistrationInput
} from '@homequest/domain';
import { z } from 'zod';
import {
	fromBase64Url,
	randomToken,
	sha256,
	signToken,
	toBase64Url,
	verifyPassphrase,
	verifyToken
} from '../../lib/crypto.ts';
import type { Db } from '../../lib/db/index.ts';
import { households, invites, members, passkeys, type Household, type Member } from '../../lib/db/schema.ts';
import type { RelyingParty } from '../../lib/origins.ts';
import { issueSession, type Access } from '../../lib/session.ts';

const HOUR_MS = 60 * 60 * 1000;
const NEW_DEVICE_INVITE_MS = HOUR_MS;
const FIRST_INVITE_MS = 7 * 24 * HOUR_MS;
const TRUSTED_AFTER_MS = 7 * 24 * HOUR_MS;
const CEREMONY_MS = 5 * 60 * 1000;
const CEREMONY_SCOPE = 'passkey.';

const ceremonyPayload = z.object({
	purpose: z.string(),
	challenge: z.string(),
	memberId: z.string().nullable(),
	expiresAt: z.number()
});

type Context = { db: Db; secret: string; party: RelyingParty };
type Registration = { ceremony: string; credential: RegistrationInput };
type NewPasskey = Pick<typeof passkeys.$inferInsert, 'id' | 'publicKey' | 'counter' | 'transportsJson'>;

const encoder = new TextEncoder();
const unverifiable = () => new HTTPException(400, { message: 'Vérification impossible, réessaie.' });

function openCeremony(secret: string, purpose: PasskeyPurpose, challenge: string, memberId: string | null) {
	return signToken(secret, CEREMONY_SCOPE, { purpose, challenge, memberId, expiresAt: Date.now() + CEREMONY_MS });
}

async function closeCeremony(secret: string, purpose: PasskeyPurpose, token: string) {
	const ceremony = await verifyToken(secret, CEREMONY_SCOPE, token, ceremonyPayload);
	if (ceremony?.purpose !== purpose || ceremony.expiresAt < Date.now())
		throw new HTTPException(400, { message: 'La demande a expiré, réessaie.' });
	return ceremony;
}

async function verified<T extends { verified: boolean }>(verification: Promise<T>) {
	const result = await verification.catch((error: unknown) => {
		console.warn('Passkey verification failed', error);
		return null;
	});
	if (!result?.verified) throw unverifiable();
	return result;
}

async function startRegistration(
	{ db, secret, party }: Context,
	purpose: PasskeyPurpose,
	account: { memberId: string; memberName: string; householdName: string }
) {
	const existing = await db
		.select({ id: passkeys.id, transportsJson: passkeys.transportsJson })
		.from(passkeys)
		.where(eq(passkeys.memberId, account.memberId));
	const options = await generateRegistrationOptions({
		rpName: 'HomeQuest',
		rpID: party.id,
		userID: encoder.encode(account.memberId),
		userName: `${account.memberName} · ${account.householdName}`,
		userDisplayName: account.memberName,
		excludeCredentials: existing.map(({ id, transportsJson }) => ({
			id,
			transports: z.array(z.string()).parse(JSON.parse(transportsJson))
		})),
		authenticatorSelection: { residentKey: 'required', userVerification: 'required' }
	});
	return {
		kind: 'registration' as const,
		options,
		ceremony: await openCeremony(secret, purpose, options.challenge, account.memberId)
	};
}

async function startAuthentication({ secret, party }: Context) {
	const options = await generateAuthenticationOptions({ rpID: party.id, userVerification: 'required' });
	return {
		kind: 'authentication' as const,
		options,
		ceremony: await openCeremony(secret, 'enter', options.challenge, null)
	};
}

async function finishRegistration(
	{ secret, party }: Context,
	purpose: PasskeyPurpose,
	{ ceremony, credential }: Registration
) {
	const { challenge, memberId } = await closeCeremony(secret, purpose, ceremony);
	const { registrationInfo } = await verified(
		verifyRegistrationResponse({
			response: { ...credential, clientExtensionResults: {} },
			expectedChallenge: challenge,
			expectedOrigin: party.origins,
			expectedRPID: party.id
		})
	);
	if (!memberId || !registrationInfo) throw unverifiable();

	const { id, publicKey, counter, transports = [] } = registrationInfo.credential;
	const passkey: NewPasskey = {
		id,
		publicKey: toBase64Url(publicKey),
		counter,
		transportsJson: JSON.stringify(transports)
	};
	return { memberId, passkey };
}

async function hasPasskey(db: Db, memberId: string): Promise<boolean> {
	return (await db.$count(passkeys, eq(passkeys.memberId, memberId))) > 0;
}

async function savePasskey(db: Db, member: Member, passkey: NewPasskey, linkedByMemberId: string | null = null) {
	const needsReview = linkedByMemberId !== null && (await hasPasskey(db, member.id));
	await db.batch([
		db.insert(passkeys).values({ ...passkey, memberId: member.id, linkedByMemberId, needsReview }),
		db
			.update(households)
			.set({ passphraseHash: '' })
			.where(
				and(
					eq(households.id, member.householdId),
					sql`not exists (
						select 1 from ${members}
						where ${members.householdId} = ${member.householdId}
						and not exists (select 1 from ${passkeys} where ${passkeys.memberId} = ${members.id})
					)`
				)
			)
	]);
}

export async function startPasskey(context: Context, access: Access | null, request: PasskeyRequest) {
	switch (request.purpose) {
		case 'enter':
			return startAuthentication(context);
		case 'create':
			return startRegistration(context, 'create', {
				memberId: crypto.randomUUID(),
				memberName: request.household.myName,
				householdName: request.household.name
			});
		case 'join': {
			const { member, household } = await requireInvite(context.db, request.token);
			return startRegistration(context, 'join', {
				memberId: member.id,
				memberName: request.profile?.name ?? member.name,
				householdName: household.name
			});
		}
		case 'protect': {
			if (!access?.member) throw new HTTPException(401, { message: 'Reconnecte-toi pour continuer.' });
			return startRegistration(context, 'protect', {
				memberId: access.member.id,
				memberName: access.member.name,
				householdName: access.household.name
			});
		}
	}
}

export async function createHousehold(context: Context, registration: Registration, input: HouseholdInput) {
	const { memberId, passkey } = await finishRegistration(context, 'create', registration);
	const householdId = crypto.randomUUID();
	const newMembers = [{ id: memberId, name: input.myName, mascot: input.mascot, color: pickAppearance([]).color }];
	for (const name of input.otherNames)
		newMembers.push({ id: crypto.randomUUID(), name, ...pickAppearance(newMembers) });

	const { db, secret } = context;
	await db.batch([
		db.insert(households).values({ id: householdId, name: input.name, nameKey: householdId, timezone: input.timezone }),
		db.insert(members).values(newMembers.map((member) => ({ ...member, householdId }))),
		db.insert(passkeys).values({ ...passkey, memberId })
	]);
	return issueSession(secret, { householdId, memberId, passkeyId: passkey.id });
}

export async function signIn({ db, secret, party }: Context, ceremony: string, credential: AuthenticationInput) {
	const { challenge } = await closeCeremony(secret, 'enter', ceremony);
	const [found] = await db
		.select({ passkey: passkeys, member: members })
		.from(passkeys)
		.innerJoin(members, eq(members.id, passkeys.memberId))
		.where(eq(passkeys.id, credential.id));
	if (!found)
		throw new HTTPException(400, { message: 'Cet accès n’existe plus. Demande un nouveau lien à ton foyer.' });

	const { passkey, member } = found;
	const { authenticationInfo } = await verified(
		verifyAuthenticationResponse({
			response: { ...credential, clientExtensionResults: {} },
			expectedChallenge: challenge,
			expectedOrigin: party.origins,
			expectedRPID: party.id,
			credential: { id: passkey.id, publicKey: fromBase64Url(passkey.publicKey), counter: passkey.counter }
		})
	);
	await db.update(passkeys).set({ counter: authenticationInfo.newCounter }).where(eq(passkeys.id, passkey.id));
	return issueSession(secret, { householdId: member.householdId, memberId: member.id, passkeyId: passkey.id });
}

function householdNameKey(name: string) {
	return name.normalize('NFKC').toLocaleLowerCase('fr').replace(/\s+/g, ' ');
}

export async function signInWithPassphrase({ db, secret }: Context, householdName: string, passphrase: string) {
	const household = await db.query.households.findFirst({
		where: eq(households.nameKey, householdNameKey(householdName))
	});
	const valid = household ? await verifyPassphrase(passphrase, household.passphraseHash) : false;
	if (!household || !valid) throw new HTTPException(400, { message: 'Foyer ou mot de passe incorrect.' });
	return issueSession(secret, { householdId: household.id, memberId: null, passkeyId: null });
}

export async function listOpenProfiles(db: Db, householdId: string) {
	return db
		.select({ id: members.id, name: members.name, mascot: members.mascot })
		.from(members)
		.leftJoin(passkeys, eq(passkeys.memberId, members.id))
		.where(and(eq(members.householdId, householdId), isNull(passkeys.id)))
		.orderBy(asc(members.createdAt), sql`${members}.rowid`);
}

export async function openProfile({ db, secret }: Context, householdId: string, memberId: string) {
	const profiles = await listOpenProfiles(db, householdId);
	if (!profiles.some((profile) => profile.id === memberId))
		throw new HTTPException(409, { message: 'Ce compte est protégé. Entre avec ton propre accès.' });
	return issueSession(secret, { householdId, memberId, passkeyId: null });
}

export async function protectMember(
	context: Context,
	member: Member,
	currentPasskeyId: string | null,
	registration: Registration
) {
	if (currentPasskeyId) throw new HTTPException(409, { message: 'Ton accès est déjà activé.' });
	const { memberId, passkey } = await finishRegistration(context, 'protect', registration);
	if (memberId !== member.id) throw unverifiable();
	await savePasskey(context.db, member, passkey);
	return issueSession(context.secret, { householdId: member.householdId, memberId: member.id, passkeyId: passkey.id });
}

export async function createInvite(db: Db, household: Household, creator: Member, memberId: string) {
	const member = await db.query.members.findFirst({
		where: and(eq(members.id, memberId), eq(members.householdId, household.id))
	});
	if (!member) throw new HTTPException(404, { message: 'Membre introuvable.' });

	const token = randomToken();
	const lifetime = (await hasPasskey(db, member.id)) ? NEW_DEVICE_INVITE_MS : FIRST_INVITE_MS;
	await db.batch([
		db.delete(invites).where(eq(invites.memberId, member.id)),
		db.insert(invites).values({
			memberId: member.id,
			createdByMemberId: creator.id,
			tokenHash: await sha256(token),
			expiresAt: new Date(Date.now() + lifetime)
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

async function requireInvite(db: Db, token: string) {
	const invite = await findInvite(db, token);
	if (!invite) throw new HTTPException(404, { message: 'Ce lien ne marche plus. Demandes-en un nouveau.' });
	return invite;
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
		isNewDevice: await hasPasskey(db, member.id),
		connectedAs: access?.member && access.member.id !== member.id ? access.member.name : null
	};
}

export async function acceptInvite(
	context: Context,
	access: Access | null,
	token: string,
	registration: Registration,
	profile: JoinProfileInput | undefined
) {
	const { db, secret } = context;
	const { id, member, creator } = await requireInvite(db, token);
	if (access?.member && access.member.id !== member.id)
		throw new HTTPException(409, { message: `Ce lien est pour ${member.name}.` });

	const isNewDevice = await hasPasskey(db, member.id);
	if (!isNewDevice && !profile) throw new HTTPException(400, { message: 'Ton prénom : champ requis.' });
	const { memberId, passkey } = await finishRegistration(context, 'join', registration);
	if (memberId !== member.id) throw unverifiable();

	const consumed = await db.delete(invites).where(eq(invites.id, id)).returning({ id: invites.id });
	if (consumed.length === 0)
		throw new HTTPException(409, { message: 'Ce lien vient de servir. Demandes-en un nouveau.' });
	if (profile && !isNewDevice) await db.update(members).set(profile).where(eq(members.id, member.id));
	await savePasskey(db, member, passkey, creator.id);
	return issueSession(secret, { householdId: member.householdId, memberId: member.id, passkeyId: passkey.id });
}

export async function listDevicesToReview(db: Db, memberId: string, currentPasskeyId: string | null) {
	const devices = await db
		.select({
			id: passkeys.id,
			needsReview: passkeys.needsReview,
			createdAt: passkeys.createdAt,
			linkedBy: members.name,
			linkedByMemberId: passkeys.linkedByMemberId
		})
		.from(passkeys)
		.leftJoin(members, eq(members.id, passkeys.linkedByMemberId))
		.where(eq(passkeys.memberId, memberId));

	const current = devices.find((device) => device.id === currentPasskeyId);
	const isTrusted = current && (!current.needsReview || current.createdAt.getTime() < Date.now() - TRUSTED_AFTER_MS);
	return isTrusted ? devices.filter((device) => device.needsReview && device.id !== current.id) : [];
}

export async function reviewDevice(
	db: Db,
	memberId: string,
	currentPasskeyId: string | null,
	deviceId: string,
	verdict: 'trust' | 'evict'
) {
	const reviewable = await listDevicesToReview(db, memberId, currentPasskeyId);
	if (!reviewable.some((device) => device.id === deviceId))
		throw new HTTPException(409, { message: 'Cet appareil n’est plus à vérifier.' });

	if (verdict === 'trust') {
		await db.update(passkeys).set({ needsReview: false }).where(eq(passkeys.id, deviceId));
	} else {
		await db.batch([
			db.delete(passkeys).where(eq(passkeys.id, deviceId)),
			db.delete(invites).where(eq(invites.memberId, memberId))
		]);
	}
}
