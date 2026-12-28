import type { Context } from 'hono';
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

export async function handleAuth(c: Context<AppEnv>, body?: unknown): Promise<Response> {
	const auth = c.get('auth');
	if (body === undefined) return normalizeAuthResponse(await auth.handler(c.req.raw));

	const headers = new Headers(c.req.raw.headers);
	headers.delete('content-length');
	const request = new Request(c.req.url, { method: c.req.method, headers, body: JSON.stringify(body) });
	return normalizeAuthResponse(await auth.handler(request));
}
