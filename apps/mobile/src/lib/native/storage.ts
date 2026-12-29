const loadKeychain = async () => (await import('@aparajita/capacitor-secure-storage')).SecureStorage;

export async function readSecret(key: string): Promise<string | null> {
	return (await loadKeychain()).getItem(key);
}

export async function writeSecret(key: string, value: string): Promise<void> {
	await (await loadKeychain()).setItem(key, value);
}

export async function deleteSecret(key: string): Promise<void> {
	await (await loadKeychain()).removeItem(key);
}
