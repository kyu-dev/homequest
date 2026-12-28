import { isNative } from '#lib/native/platform.ts';
import { deleteSecret, readSecret, writeSecret } from '#lib/native/storage.ts';

const KEY = 'hq_session';

let token: Promise<string | null> | undefined;

export function readToken(): Promise<string | null> {
	if (!isNative) return Promise.resolve(null);
	if (token) return token;
	const reading = readSecret(KEY);
	token = reading;
	reading.catch(() => {
		if (token === reading) token = undefined;
	});
	return reading;
}

export async function saveToken(value: string) {
	if (!isNative) return;
	token = Promise.resolve(value);
	await writeSecret(KEY, value);
}

export async function forgetToken() {
	token = Promise.resolve(null);
	if (!isNative) return;
	await deleteSecret(KEY);
}
