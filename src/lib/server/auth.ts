import { dev } from '$app/env';
import type { Cookies } from '@sveltejs/kit';
import { env } from 'cloudflare:workers';

const PBKDF2_ITERATIONS = 100_000;
const SESSION_COOKIE = 'hq_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const DEV_SESSION_SECRET = 'homequest-dev-only-session-secret';

const encoder = new TextEncoder();

export type Session = { householdId: string; memberId: string | null };

function toBase64Url(bytes: Uint8Array): string {
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
	const binary = atob(value.replaceAll('-', '+').replaceAll('_', '/'));
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
	return diff === 0;
}

async function derivePassphrase(passphrase: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
	const key = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, [
		'deriveBits'
	]);
	const bits = await crypto.subtle.deriveBits(
		{ name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
		key,
		256
	);
	return new Uint8Array(bits);
}

export async function hashPassphrase(passphrase: string): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const hash = await derivePassphrase(passphrase, salt, PBKDF2_ITERATIONS);
	return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${toBase64Url(salt)}$${toBase64Url(hash)}`;
}

export async function verifyPassphrase(passphrase: string, stored: string): Promise<boolean> {
	const [scheme, iterations, salt, hash] = stored.split('$');
	if (scheme !== 'pbkdf2-sha256' || !iterations || !salt || !hash) return false;
	const derived = await derivePassphrase(passphrase, fromBase64Url(salt), Number(iterations));
	return timingSafeEqual(derived, fromBase64Url(hash));
}

function sessionSecret(): string {
	const secret = env.SESSION_SECRET;
	if (secret) return secret;
	if (dev) return DEV_SESSION_SECRET;
	throw new Error('SESSION_SECRET is not configured');
}

async function hmacKey() {
	return crypto.subtle.importKey(
		'raw',
		encoder.encode(sessionSecret()),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign', 'verify']
	);
}

async function signSession(session: Session): Promise<string> {
	const payload = toBase64Url(encoder.encode(JSON.stringify(session)));
	const signature = await crypto.subtle.sign('HMAC', await hmacKey(), encoder.encode(payload));
	return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

async function verifySession(token: string): Promise<Session | null> {
	const [payload, signature] = token.split('.');
	if (!payload || !signature) return null;
	try {
		const valid = await crypto.subtle.verify(
			'HMAC',
			await hmacKey(),
			fromBase64Url(signature),
			encoder.encode(payload)
		);
		if (!valid) return null;
		const session = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as Session;
		if (typeof session.householdId !== 'string') return null;
		return { householdId: session.householdId, memberId: session.memberId ?? null };
	} catch {
		return null;
	}
}

export async function readSession(cookies: Cookies): Promise<Session | null> {
	const token = cookies.get(SESSION_COOKIE);
	return token ? verifySession(token) : null;
}

export async function writeSession(cookies: Cookies, session: Session) {
	cookies.set(SESSION_COOKIE, await signSession(session), {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: SESSION_MAX_AGE_SECONDS
	});
}

export function clearSession(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}
