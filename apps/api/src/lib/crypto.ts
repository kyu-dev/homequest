import type { z } from 'zod';

const encoder = new TextEncoder();

export function toBase64Url(bytes: Uint8Array): string {
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
	return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), (character) => character.charCodeAt(0));
}

export function randomToken(): string {
	return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function sha256(value: string): Promise<string> {
	return toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
}

function hmacKey(secret: string) {
	return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
		'sign',
		'verify'
	]);
}

export async function signToken(secret: string, scope: string, payload: object): Promise<string> {
	const encoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
	const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(scope + encoded));
	return `${encoded}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifyToken<T extends z.ZodType>(
	secret: string,
	scope: string,
	token: string,
	payload: T
): Promise<z.output<T> | null> {
	const [encoded, signature] = token.split('.');
	if (!encoded || !signature) return null;
	try {
		const valid = await crypto.subtle.verify(
			'HMAC',
			await hmacKey(secret),
			fromBase64Url(signature),
			encoder.encode(scope + encoded)
		);
		return valid
			? (payload.safeParse(JSON.parse(new TextDecoder().decode(fromBase64Url(encoded)))).data ?? null)
			: null;
	} catch {
		return null;
	}
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
	if (a.length !== b.length) return false;
	let difference = 0;
	a.forEach((byte, index) => (difference |= byte ^ (b[index] ?? 0)));
	return difference === 0;
}

export async function verifyPassphrase(passphrase: string, stored: string): Promise<boolean> {
	const [scheme, iterations, salt, hash] = stored.split('$');
	if (scheme !== 'pbkdf2-sha256' || !iterations || !salt || !hash) return false;
	const key = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveBits']);
	const derived = await crypto.subtle.deriveBits(
		{ name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64Url(salt), iterations: Number(iterations) },
		key,
		256
	);
	return sameBytes(new Uint8Array(derived), fromBase64Url(hash));
}
