const DEV_ORIGINS = import.meta.env.DEV ? ['http://localhost:5173', 'http://localhost:8787'] : [];

export function trustedOrigins(baseURL: string): string[] {
	return [...new Set([new URL(baseURL).origin, ...DEV_ORIGINS])];
}
