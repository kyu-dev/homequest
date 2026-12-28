import type { AuthenticationInput, RegistrationInput } from '@homequest/domain';
import { fromBase64Url, toBase64Url } from '../src/lib/crypto.ts';
import { ORIGIN } from './household.ts';

const USER_PRESENT_AND_VERIFIED = 0x05;
const ATTESTED_CREDENTIAL = 0x40;

const encoder = new TextEncoder();
const textToken = (value: string) => [0x60 + value.length, ...encoder.encode(value)];
const digest = async (bytes: Uint8Array<ArrayBuffer>) => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));

function derInteger(bytes: Uint8Array): number[] {
	const start = bytes.findIndex((byte) => byte !== 0);
	const digits = Array.from(bytes.subarray(start));
	if ((digits[0] ?? 0) & 0x80) digits.unshift(0);
	return [0x02, digits.length, ...digits];
}

function toDer(signature: Uint8Array): Uint8Array {
	const body = [...derInteger(signature.slice(0, 32)), ...derInteger(signature.slice(32))];
	return Uint8Array.from([0x30, body.length, ...body]);
}

export async function createAuthenticator(origin = ORIGIN) {
	const id = crypto.getRandomValues(new Uint8Array(32));
	const keys = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
		'sign',
		'verify'
	])) as CryptoKeyPair;
	const { x = '', y = '' } = (await crypto.subtle.exportKey('jwk', keys.publicKey)) as JsonWebKey;
	let counter = 0;

	const publicKey = [
		0xa5,
		0x01,
		0x02,
		0x03,
		0x26,
		0x20,
		0x01,
		0x21,
		0x58,
		0x20,
		...fromBase64Url(x),
		0x22,
		0x58,
		0x20,
		...fromBase64Url(y)
	];
	const credential = { id: toBase64Url(id), rawId: toBase64Url(id), type: 'public-key' as const };

	const describeClient = (type: string, challenge: string) =>
		encoder.encode(JSON.stringify({ type, challenge, origin, crossOrigin: false }));

	async function describeDevice(rpId: string, flags: number, attested: number[] = []) {
		return Uint8Array.from([...(await digest(encoder.encode(rpId))), flags, 0, 0, 0, counter, ...attested]);
	}

	return {
		id: credential.id,

		async register(options: { challenge: string; rp: { id?: string } }): Promise<RegistrationInput> {
			const attested = [...new Uint8Array(16), 0, id.length, ...id, ...publicKey];
			const device = await describeDevice(
				options.rp.id ?? '',
				USER_PRESENT_AND_VERIFIED | ATTESTED_CREDENTIAL,
				attested
			);
			const attestation = [
				0xa3,
				...textToken('fmt'),
				...textToken('none'),
				...textToken('attStmt'),
				0xa0,
				...textToken('authData'),
				0x58,
				device.length,
				...device
			];
			return {
				...credential,
				response: {
					clientDataJSON: toBase64Url(describeClient('webauthn.create', options.challenge)),
					attestationObject: toBase64Url(Uint8Array.from(attestation)),
					transports: ['internal']
				}
			};
		},

		async authenticate(options: { challenge: string; rpId?: string }): Promise<AuthenticationInput> {
			counter++;
			const client = describeClient('webauthn.get', options.challenge);
			const device = await describeDevice(options.rpId ?? '', USER_PRESENT_AND_VERIFIED);
			const signed = Uint8Array.from([...device, ...(await digest(client))]);
			const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keys.privateKey, signed);
			return {
				...credential,
				response: {
					clientDataJSON: toBase64Url(client),
					authenticatorData: toBase64Url(device),
					signature: toBase64Url(toDer(new Uint8Array(signature)))
				}
			};
		}
	};
}

export type Authenticator = Awaited<ReturnType<typeof createAuthenticator>>;
