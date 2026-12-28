import {
	startAuthentication,
	startRegistration,
	type PublicKeyCredentialCreationOptionsJSON,
	type PublicKeyCredentialRequestOptionsJSON
} from '@simplewebauthn/browser';
import type { AuthenticationInput, RegistrationCredential } from '@homequest/domain';
import { FriendlyError } from '../errors.ts';
import { isNative } from './platform.ts';

type RegistrationOptions = Omit<PublicKeyCredentialCreationOptionsJSON, 'extensions'>;
type AuthenticationOptions = Omit<PublicKeyCredentialRequestOptionsJSON, 'extensions'>;

const FAILURES: Record<string, string> = {
	NotAllowedError: 'Rien n’a été validé. Réessaie quand tu veux.',
	InvalidStateError: 'Cet appareil est déjà relié à ce compte. Entre directement depuis l’accueil.'
};

const loadNativePasskeys = async () => (await import('@capgo/capacitor-passkey')).CapacitorPasskey;

const toNativeDescriptors = (credentials: { id: string }[] = []) =>
	credentials.map(({ id }) => ({ id, type: 'public-key' as const }));

function readFailureName(cause: unknown): string {
	if (typeof cause !== 'object' || cause === null) return '';
	if ('data' in cause && typeof cause.data === 'object' && cause.data && 'name' in cause.data)
		return String(cause.data.name);
	return 'name' in cause ? String(cause.name) : '';
}

async function prompt<T>(ask: () => Promise<T>): Promise<T> {
	if (!isNative && !window.PublicKeyCredential)
		throw new FriendlyError('Ce navigateur ne sait pas le faire. Ouvre cette page dans Safari ou Chrome.');
	try {
		return await ask();
	} catch (cause) {
		throw new FriendlyError(FAILURES[readFailureName(cause)] ?? 'Ça n’a pas marché. Réessaie dans un instant.', {
			cause
		});
	}
}

export function createPasskey(options: RegistrationOptions): Promise<RegistrationCredential> {
	return prompt<RegistrationCredential>(async () => {
		if (!isNative) return startRegistration({ optionsJSON: options });
		const passkeys = await loadNativePasskeys();
		return passkeys.createCredential({
			origin: `https://${options.rp.id}`,
			publicKey: { ...options, excludeCredentials: toNativeDescriptors(options.excludeCredentials) }
		});
	});
}

export function usePasskey(options: AuthenticationOptions): Promise<AuthenticationInput> {
	return prompt<AuthenticationInput>(async () => {
		if (!isNative) return startAuthentication({ optionsJSON: options });
		const passkeys = await loadNativePasskeys();
		return passkeys.getCredential({
			origin: `https://${options.rpId}`,
			publicKey: { ...options, allowCredentials: toNativeDescriptors(options.allowCredentials) }
		});
	});
}
