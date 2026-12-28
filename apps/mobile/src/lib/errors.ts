export class FriendlyError extends Error {}

export function describeFailure(cause: unknown): string {
	return cause instanceof FriendlyError ? cause.message : 'Ça a coincé de notre côté. Réessaie dans un instant.';
}
