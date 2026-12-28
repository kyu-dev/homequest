import type { Context } from 'hono';
import { isNativeOrigin } from '../../lib/origins.ts';
import type { AppEnv } from '../../middleware/context.ts';

const GENERIC = 'Ça a coincé de notre côté. Réessaie dans un instant.';
const TOO_MANY = 'Trop de tentatives. Réessaie dans un instant.';

const AUTH_MESSAGES: Record<string, string> = {
	INVALID_EMAIL_OR_PASSWORD: 'E-mail ou mot de passe incorrect.',
	INVALID_PASSWORD: 'E-mail ou mot de passe incorrect.',
	INVALID_EMAIL: 'E-mail invalide.',
	USER_NOT_FOUND: 'E-mail ou mot de passe incorrect.',
	USER_ALREADY_EXISTS: 'Un compte existe déjà avec cet e-mail.',
	USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Un compte existe déjà avec cet e-mail.',
	PASSWORD_TOO_SHORT: 'Mot de passe : 8 caractères minimum.',
	PASSWORD_TOO_LONG: 'Mot de passe : 128 caractères maximum.',
	FAILED_TO_CREATE_USER: 'Impossible de créer le compte. Réessaie.',
	FAILED_TO_CREATE_SESSION: 'Impossible d’ouvrir la session. Réessaie.',
	EMAIL_PASSWORD_DISABLED: 'Connexion par e-mail indisponible.',
	EMAIL_PASSWORD_SIGN_UP_DISABLED: 'Inscription par e-mail indisponible.',
	INVALID_ORIGIN: 'Requête refusée. Réessaie depuis l’app.',
	MISSING_OR_NULL_ORIGIN: 'Requête refusée. Réessaie depuis l’app.',
	CROSS_SITE_NAVIGATION_LOGIN_BLOCKED: 'Requête refusée. Réessaie depuis l’app.',
	VALIDATION_ERROR: 'Demande invalide.'
};

function authErrorMessage(body: unknown): string {
	if (typeof body !== 'object' || body === null) return GENERIC;
	const code = 'code' in body ? String(body.code) : '';
	return AUTH_MESSAGES[code] ?? GENERIC;
}

export async function normalizeAuthResponse(response: Response): Promise<Response> {
	if (response.ok) return response;
	const type = response.headers.get('content-type') ?? '';
	if (!type.includes('application/json')) return response;

	const body: unknown = await response.json().catch(() => null);
	const headers = new Headers(response.headers);
	headers.delete('content-length');
	const error = response.status === 429 ? TOO_MANY : authErrorMessage(body);
	return new Response(JSON.stringify({ error }), { status: response.status, headers });
}

function scrubSecrets(body: unknown): unknown {
	if (typeof body !== 'object' || body === null) return body;
	const copy: Record<string, unknown> = { ...body };
	delete copy.token;
	if (typeof copy.session === 'object' && copy.session !== null) {
		const session: Record<string, unknown> = { ...(copy.session as Record<string, unknown>) };
		delete session.token;
		copy.session = session;
	}
	return copy;
}

async function stripWebSecrets(response: Response): Promise<Response> {
	const headers = new Headers(response.headers);
	headers.delete('set-auth-token');
	const exposed = headers.get('access-control-expose-headers');
	if (exposed) {
		const kept = exposed
			.split(',')
			.map((header) => header.trim())
			.filter((header) => header && header.toLowerCase() !== 'set-auth-token');
		if (kept.length) headers.set('access-control-expose-headers', kept.join(', '));
		else headers.delete('access-control-expose-headers');
	}

	const type = headers.get('content-type') ?? '';
	if (!type.includes('application/json'))
		return new Response(response.body, { status: response.status, statusText: response.statusText, headers });

	const body: unknown = await response.json().catch(() => null);
	headers.delete('content-length');
	return new Response(JSON.stringify(scrubSecrets(body)), {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}

export async function handleAuth(c: Context<AppEnv>, body?: unknown): Promise<Response> {
	const auth = c.get('auth');
	let request = c.req.raw;
	if (body !== undefined) {
		const headers = new Headers(c.req.raw.headers);
		headers.delete('content-length');
		request = new Request(c.req.url, { method: c.req.method, headers, body: JSON.stringify(body) });
	}
	const response = await normalizeAuthResponse(await auth.handler(request));
	return isNativeOrigin(c.req.header('Origin')) ? response : stripWebSecrets(response);
}
