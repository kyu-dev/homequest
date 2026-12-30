export const OFFLINE_MESSAGE = 'Pas de connexion. Réessaie dans un instant.';
export const SERVER_FAILURE_MESSAGE = 'Ça a coincé de notre côté. Réessaie dans un instant.';

export class FriendlyError extends Error {}

export function describeFailure(cause: unknown): string {
	if (cause instanceof FriendlyError) return cause.message;
	return navigator.onLine ? SERVER_FAILURE_MESSAGE : OFFLINE_MESSAGE;
}
