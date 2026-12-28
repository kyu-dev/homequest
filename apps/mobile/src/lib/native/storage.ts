import { isNative } from './platform.ts';

const loadKeychain = async () => (await import('@aparajita/capacitor-secure-storage')).SecureStorage;

export async function readSecret(key: string): Promise<string | null> {
	return isNative ? (await loadKeychain()).getItem(key) : localStorage.getItem(key);
}

export async function writeSecret(key: string, value: string): Promise<void> {
	if (isNative) await (await loadKeychain()).setItem(key, value);
	else localStorage.setItem(key, value);
}

export async function deleteSecret(key: string): Promise<void> {
	if (isNative) await (await loadKeychain()).removeItem(key);
	else localStorage.removeItem(key);
}
