export const OFFLINE_MESSAGE = 'Pas de connexion. Réessaie dans un instant.';

export class FriendlyError extends Error {}

export function describeFailure(cause: unknown): string {
	if (cause instanceof FriendlyError) return cause.message;
	return navigator.onLine ? 'Ça a coincé de notre côté. Réessaie dans un instant.' : OFFLINE_MESSAGE;
}
