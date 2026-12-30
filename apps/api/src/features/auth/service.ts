import type { Context } from 'hono';
import { REFUSED_REQUEST, UNEXPECTED_ERROR } from '../../lib/messages.ts';
import { isNativeOrigin } from '../../lib/origins.ts';
import type { AppEnv } from '../../middleware/context.ts';

const TOO_MANY_REQUESTS = 'Trop de tentatives. Réessaie dans un instant.';

const AUTH_MESSAGES: Record<string, string> = {
	INVALID_EMAIL_OR_PASSWORD: 'E-mail ou mot de passe incorrect.',
	USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Un compte existe déjà avec cet e-mail.',
	FAILED_TO_CREATE_USER: 'Impossible de créer le compte. Réessaie.',
	FAILED_TO_CREATE_SESSION: 'Impossible d’ouvrir la session. Réessaie.',
	INVALID_ORIGIN: REFUSED_REQUEST,
	MISSING_OR_NULL_ORIGIN: REFUSED_REQUEST,
	CROSS_SITE_NAVIGATION_LOGIN_BLOCKED: REFUSED_REQUEST
};

function authErrorMessage(body: unknown): string {
	if (typeof body !== 'object' || body === null) return UNEXPECTED_ERROR;
	const code = 'code' in body ? String(body.code) : '';
	return AUTH_MESSAGES[code] ?? UNEXPECTED_ERROR;
}

export async function withFrenchErrors(response: Response): Promise<Response> {
	if (response.ok) return response;
	const type = response.headers.get('content-type') ?? '';
	if (!type.includes('application/json')) return response;

	const body: unknown = await response.json().catch(() => null);
	const headers = new Headers(response.headers);
	headers.delete('content-length');
	const error = response.status === 429 ? TOO_MANY_REQUESTS : authErrorMessage(body);
	return new Response(JSON.stringify({ error }), { status: response.status, headers });
}

function withoutToken(value: unknown): unknown {
	if (typeof value !== 'object' || value === null) return value;
	const copy: Record<string, unknown> = { ...value };
	delete copy.token;
	return copy;
}

function scrubSecrets(body: unknown): unknown {
	const scrubbed = withoutToken(body);
	if (typeof scrubbed !== 'object' || scrubbed === null || !('session' in scrubbed)) return scrubbed;
	return { ...scrubbed, session: withoutToken(scrubbed.session) };
}

function withoutTokenHeaders(headers: Headers): Headers {
	const kept = new Headers(headers);
	kept.delete('set-auth-token');
	const exposed = kept.get('access-control-expose-headers');
	if (exposed) {
		const remaining = exposed
			.split(',')
			.map((header) => header.trim())
			.filter((header) => header && header.toLowerCase() !== 'set-auth-token');
		if (remaining.length) kept.set('access-control-expose-headers', remaining.join(', '));
		else kept.delete('access-control-expose-headers');
	}
	return kept;
}

export async function hideWebSecrets(response: Response): Promise<Response> {
	const headers = withoutTokenHeaders(response.headers);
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

function authRequest(c: Context<AppEnv>, body?: unknown): Request {
	if (body === undefined) return c.req.raw;
	const headers = new Headers(c.req.raw.headers);
	headers.delete('content-length');
	return new Request(c.req.url, { method: c.req.method, headers, body: JSON.stringify(body) });
}

export async function answerAuth(c: Context<AppEnv>, body?: unknown): Promise<Response> {
	const response = await c.get('auth').handler(authRequest(c, body));
	const answered = await withFrenchErrors(response);
	return isNativeOrigin(c.req.header('Origin')) ? answered : hideWebSecrets(answered);
}
