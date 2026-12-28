const NATIVE_ORIGINS = ['capacitor://localhost', 'https://localhost'];
const DEV_ORIGINS = import.meta.env.DEV ? ['http://localhost:5173'] : [];

export const appOrigins = [...NATIVE_ORIGINS, ...DEV_ORIGINS];

export type RelyingParty = { id: string; origins: string[] };

export function relyingParty(requestUrl: string): RelyingParty {
	const { hostname, origin } = new URL(requestUrl);
	return { id: hostname, origins: [origin, ...DEV_ORIGINS] };
}
