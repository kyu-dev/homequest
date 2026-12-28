import { deleteSecret, readSecret, writeSecret } from '#lib/native/storage.ts';

const KEY = 'hq_session';

let token: Promise<string | null> | undefined;

export const readToken = () => (token ??= readSecret(KEY));

export async function saveToken(value: string) {
	token = Promise.resolve(value);
	await writeSecret(KEY, value);
}

export async function forgetToken() {
	token = Promise.resolve(null);
	await deleteSecret(KEY);
}
