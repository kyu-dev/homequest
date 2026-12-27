import {
	startAuthentication,
	startRegistration,
	type PublicKeyCredentialCreationOptionsJSON,
	type PublicKeyCredentialRequestOptionsJSON
} from '@simplewebauthn/browser';

export type PasskeyPurpose = 'create' | 'join' | 'protect' | 'enter';

type OptionsReply = { error: string } | { options: unknown } | { message: string };

export class PasskeyError extends Error {}

const FAILURES: Record<string, string> = {
	NotAllowedError: 'Rien n’a été validé. Réessaie quand tu veux.',
	InvalidStateError: 'Cet appareil est déjà relié à ce compte. Entre directement depuis l’accueil.'
};

export async function askForPasskey(purpose: PasskeyPurpose, formData: FormData): Promise<string> {
	if (!window.PublicKeyCredential) throw new PasskeyError('Ce navigateur ne sait pas le faire. Ouvre cette page dans Safari ou Chrome.');

	const body = new FormData();
	for (const [name, value] of formData) body.append(name, value);
	body.set('purpose', purpose);

	try {
		const response = await fetch('/passkey/options', { method: 'POST', body });
		const reply = (await response.json()) as OptionsReply;
		if ('error' in reply) throw new PasskeyError(reply.error);
		if (!('options' in reply)) throw new PasskeyError('Ça a coincé de notre côté. Réessaie dans un instant.');
		const credential =
			purpose === 'enter'
				? await startAuthentication({ optionsJSON: reply.options as PublicKeyCredentialRequestOptionsJSON })
				: await startRegistration({ optionsJSON: reply.options as PublicKeyCredentialCreationOptionsJSON });
		return JSON.stringify(credential);
	} catch (error) {
		if (error instanceof PasskeyError) throw error;
		const name = error instanceof Error ? error.name : '';
		throw new PasskeyError(FAILURES[name] ?? 'Ça n’a pas marché. Réessaie dans un instant.');
	}
}
