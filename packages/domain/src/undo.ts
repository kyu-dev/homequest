export const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000;

export function canUndo(completedAt: Date, now = new Date()): boolean {
	return now.getTime() - completedAt.getTime() <= UNDO_WINDOW_MS;
}
