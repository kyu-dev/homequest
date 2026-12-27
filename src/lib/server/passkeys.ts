import type { Cookies } from '@sveltejs/kit';
import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse,
	type AuthenticationResponseJSON,
	type RegistrationResponseJSON
} from '@simplewebauthn/server';
import { and, eq, sql } from 'drizzle-orm';
import type { PasskeyPurpose } from '#lib/passkey.ts';
import { fromBase64Url, signToken, toBase64Url, verifyToken } from './auth';
import { getDb } from './db';
import { households, invites, members, passkeys, type Member } from './db/schema';
import { FormError } from './forms';

const CEREMONY_COOKIE = 'hq_passkey';
const CEREMONY_SCOPE = 'passkey.';
const CEREMONY_MAX_AGE_SECONDS = 300;
const TRUSTED_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

type Ceremony = { purpose: PasskeyPurpose; challenge: string; memberId: string | null; expiresAt: number };
type CeremonyEvent = { cookies: Cookies; url: URL };
type NewPasskey = Pick<typeof passkeys.$inferInsert, 'id' | 'publicKey' | 'counter' | 'transportsJson'>;

const encoder = new TextEncoder();

async function openCeremony(cookies: Cookies, ceremony: Omit<Ceremony, 'expiresAt'>) {
	const expiresAt = Date.now() + CEREMONY_MAX_AGE_SECONDS * 1000;
	cookies.set(CEREMONY_COOKIE, await signToken({ ...ceremony, expiresAt }, CEREMONY_SCOPE), {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		maxAge: CEREMONY_MAX_AGE_SECONDS
	});
}

async function closeCeremony(cookies: Cookies, purpose: PasskeyPurpose) {
	const token = cookies.get(CEREMONY_COOKIE);
	cookies.delete(CEREMONY_COOKIE, { path: '/' });
	const ceremony = token ? await verifyToken<Ceremony>(token, CEREMONY_SCOPE) : null;
	if (!ceremony?.challenge || ceremony.purpose !== purpose || (ceremony.expiresAt ?? 0) < Date.now()) {
		throw new FormError('La demande a expiré, réessaie.');
	}
	return { challenge: ceremony.challenge, memberId: ceremony.memberId ?? null };
}

function readCredential<T extends { id: string }>(form: FormData): T {
	try {
		const credential = JSON.parse(String(form.get('credential') ?? '')) as T;
		if (typeof credential.id !== 'string') throw new TypeError('Missing credential id');
		return credential;
	} catch {
		throw new FormError('Vérification impossible, réessaie.');
	}
}

async function verified<T extends { verified: boolean }>(verification: Promise<T>): Promise<T & { verified: true }> {
	const result = await verification.catch((error: unknown) => {
		console.warn('Passkey verification failed', error);
		return null;
	});
	if (!result?.verified) throw new FormError('Vérification impossible, réessaie.');
	return result as T & { verified: true };
}

export async function startRegistration(
	{ cookies, url }: CeremonyEvent,
	purpose: PasskeyPurpose,
	account: { memberId: string; memberName: string; householdName: string }
) {
	const existing = await getDb().select().from(passkeys).where(eq(passkeys.memberId, account.memberId));
	const options = await generateRegistrationOptions({
		rpName: 'HomeQuest',
		rpID: url.hostname,
		userID: encoder.encode(account.memberId),
		userName: `${account.memberName} · ${account.householdName}`,
		userDisplayName: account.memberName,
		excludeCredentials: existing.map(({ id, transportsJson }) => ({ id, transports: JSON.parse(transportsJson) as string[] })),
		authenticatorSelection: { residentKey: 'required', userVerification: 'required' }
	});
	await openCeremony(cookies, { purpose, challenge: options.challenge, memberId: account.memberId });
	return options;
}

export async function finishRegistration(
	{ cookies, url }: CeremonyEvent,
	purpose: PasskeyPurpose,
	form: FormData
): Promise<{ memberId: string; passkey: NewPasskey }> {
	const { challenge, memberId } = await closeCeremony(cookies, purpose);
	const response = readCredential<RegistrationResponseJSON>(form);
	const { registrationInfo } = await verified(
		verifyRegistrationResponse({
			response,
			expectedChallenge: challenge,
			expectedOrigin: url.origin,
			expectedRPID: url.hostname
		})
	);
	if (!memberId || !registrationInfo) throw new FormError('Vérification impossible, réessaie.');

	const { id, publicKey, counter, transports = [] } = registrationInfo.credential;
	return {
		memberId,
		passkey: { id, publicKey: toBase64Url(publicKey), counter, transportsJson: JSON.stringify(transports) }
	};
}

export async function startAuthentication({ cookies, url }: CeremonyEvent) {
	const options = await generateAuthenticationOptions({ rpID: url.hostname, userVerification: 'required' });
	await openCeremony(cookies, { purpose: 'enter', challenge: options.challenge, memberId: null });
	return options;
}

export async function finishAuthentication({ cookies, url }: CeremonyEvent, form: FormData): Promise<{ member: Member; passkeyId: string }> {
	const { challenge } = await closeCeremony(cookies, 'enter');
	const response = readCredential<AuthenticationResponseJSON>(form);
	const db = getDb();
	const [found] = await db
		.select({ passkey: passkeys, member: members })
		.from(passkeys)
		.innerJoin(members, eq(members.id, passkeys.memberId))
		.where(eq(passkeys.id, response.id));
	if (!found) throw new FormError('Cet accès n’existe plus. Demande un nouveau lien à ton foyer.');

	const { authenticationInfo } = await verified(
		verifyAuthenticationResponse({
			response,
			expectedChallenge: challenge,
			expectedOrigin: url.origin,
			expectedRPID: url.hostname,
			credential: {
				id: found.passkey.id,
				publicKey: fromBase64Url(found.passkey.publicKey),
				counter: found.passkey.counter
			}
		})
	);
	await db.update(passkeys).set({ counter: authenticationInfo.newCounter }).where(eq(passkeys.id, found.passkey.id));
	return { member: found.member, passkeyId: found.passkey.id };
}

export async function hasPasskey(memberId: string): Promise<boolean> {
	return (await getDb().$count(passkeys, eq(passkeys.memberId, memberId))) > 0;
}

export async function savePasskey(member: Member, passkey: NewPasskey, linkedByMemberId: string | null = null) {
	const needsReview = linkedByMemberId !== null && (await hasPasskey(member.id));
	const db = getDb();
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

export async function listDevicesToReview(memberId: string, currentPasskeyId: string | null) {
	const devices = await getDb()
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

export async function reviewDevice(memberId: string, currentPasskeyId: string | null, deviceId: string, verdict: 'trust' | 'evict') {
	const reviewable = await listDevicesToReview(memberId, currentPasskeyId);
	if (!reviewable.some((device) => device.id === deviceId)) throw new FormError('Cet appareil n’est plus à vérifier.');

	const db = getDb();
	if (verdict === 'trust') {
		await db.update(passkeys).set({ needsReview: false }).where(eq(passkeys.id, deviceId));
	} else {
		await db.batch([db.delete(passkeys).where(eq(passkeys.id, deviceId)), db.delete(invites).where(eq(invites.memberId, memberId))]);
	}
}
