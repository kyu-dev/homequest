export const NATIVE_ORIGINS = ['capacitor://localhost', 'https://localhost'];
const WEB_ORIGINS = [
	'https://homequest.kyufondation.workers.dev',
	'https://homequest-staging.kyufondation.workers.dev'
];
const DEV_ORIGINS = import.meta.env.DEV ? ['http://localhost:5173', 'http://localhost:8787'] : [];

export const corsOrigins = [...NATIVE_ORIGINS, ...WEB_ORIGINS, ...DEV_ORIGINS];

export function isNativeOrigin(origin: string | undefined): boolean {
	return origin !== undefined && NATIVE_ORIGINS.includes(origin);
}

export function trustedOrigins(baseURL: string): string[] {
	return [...new Set([new URL(baseURL).origin, ...corsOrigins])];
}
