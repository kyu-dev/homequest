import type { Platform } from '#lib/native/platform.ts';

export const unlockName: Record<Platform, string> = {
	ios: 'Face ID',
	android: 'ton empreinte',
	desktop: 'ton appareil'
};

export const unlockHint: Record<Platform, string> = {
	ios: 'Ton iPhone te demandera Face ID ou Touch ID. Aucun mot de passe à retenir.',
	android: 'Ton téléphone te demandera ton empreinte ou ton code. Aucun mot de passe à retenir.',
	desktop: 'Ton appareil te demandera ton empreinte ou son code. Aucun mot de passe à retenir.'
};
