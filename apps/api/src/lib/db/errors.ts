export function isUniqueViolation(error: unknown): boolean {
	return error instanceof Error && /unique constraint failed/i.test(error.message);
}
