import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../../app.ts';
import { connect, fetchApi, ORIGIN } from '../../../test/household.ts';
import { hideSessionToken, withFrenchErrors } from './service.ts';

const password = 'mot-de-passe-test';
const uniqueEmail = (name: string) => `${name.toLowerCase()}-${crypto.randomUUID()}@homequest.test`;

let testIp = '';
let ipSequence = 0;
beforeEach(() => {
	testIp = `10.0.0.${++ipSequence}`;
});

afterEach(() => {
	vi.unstubAllEnvs();
});

const TRUSTED = 'https://homequest.kyufondation.workers.dev';

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
	fetchApi(`${ORIGIN}${path}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': testIp, Origin: TRUSTED, ...headers },
		body: JSON.stringify(body)
	});

const get = (path: string, headers: Record<string, string> = {}) =>
	fetchApi(`${ORIGIN}${path}`, { headers: { 'cf-connecting-ip': testIp, Origin: TRUSTED, ...headers } });

const signUp = (name: string, email = uniqueEmail(name)) =>
	post('/api/auth/sign-up/email', { name, email, password }).then((response) => ({ response, email }));

const signIn = (email: string, secret = password) => post('/api/auth/sign-in/email', { email, password: secret });

const cookieOf = (response: Response) =>
	response.headers
		.getSetCookie()
		.map((cookie) => cookie.split(';')[0])
		.join('; ');

async function sessionOf(cookie: string) {
	const response = await get('/api/auth/get-session', cookie ? { Cookie: cookie } : {});
	return (await response.json()) as { user: { id: string; email: string } } | null;
}

describe('signing up', () => {
	it('creates an account and opens a session carried by the cookie', async () => {
		const { response, email } = await signUp('Alex');
		expect(response.status).toBe(200);

		const session = await sessionOf(cookieOf(response));
		expect(session?.user.email).toBe(email);
	});

	it('refuses an email that already has an account', async () => {
		const { email } = await signUp('Alex');
		const again = await post('/api/auth/sign-up/email', { name: 'Autre', email, password });
		expect([again.status, await again.json()]).toEqual([422, { error: 'Un compte existe déjà avec cet e-mail.' }]);
	});

	it('explains a short password and a bad email in French', async () => {
		const short = await post('/api/auth/sign-up/email', {
			name: 'Alex',
			email: uniqueEmail('alex'),
			password: 'court'
		});
		expect([short.status, await short.json()]).toEqual([400, { error: 'Mot de passe : 8 caractères minimum.' }]);

		const badEmail = await post('/api/auth/sign-up/email', { name: 'Alex', email: 'pas-un-email', password });
		expect([badEmail.status, await badEmail.json()]).toEqual([400, { error: 'E-mail invalide.' }]);
	});
});

describe('signing in', () => {
	it('opens a session with the right password', async () => {
		const { email } = await signUp('Alex');
		const response = await signIn(email);
		expect(response.status).toBe(200);

		const session = await sessionOf(cookieOf(response));
		expect(session?.user.email).toBe(email);
	});

	it('refuses a wrong password and an unknown email alike', async () => {
		const { email } = await signUp('Alex');
		const wrong = await signIn(email, 'mauvais-mot-de-passe');
		expect([wrong.status, await wrong.json()]).toEqual([401, { error: 'E-mail ou mot de passe incorrect.' }]);

		const unknown = await signIn(uniqueEmail('personne'));
		expect([unknown.status, await unknown.json()]).toEqual([401, { error: 'E-mail ou mot de passe incorrect.' }]);
	});

	it('throttles repeated attempts from the same client with a French message', async () => {
		const email = uniqueEmail('brute');
		const statuses = [];
		for (let count = 0; count < 3; count++) statuses.push((await signIn(email, 'mauvais-mot-de-passe')).status);
		expect(statuses).toEqual([401, 401, 401]);

		const blocked = await signIn(email, 'mauvais-mot-de-passe');
		expect([blocked.status, await blocked.json()]).toEqual([
			429,
			{ error: 'Trop de tentatives. Réessaie dans un instant.' }
		]);
	});
});

describe('signing out', () => {
	it('revokes the session so the cookie stops working', async () => {
		const { response } = await signUp('Alex');
		const cookie = cookieOf(response);
		expect(await sessionOf(cookie)).not.toBeNull();

		const out = await post('/api/auth/sign-out', {}, { Cookie: cookie });
		expect(out.status).toBe(200);
		expect(await sessionOf(cookie)).toBeNull();
	});
});

describe('the session guard', () => {
	it('answers 401 without a session and with a forged token', async () => {
		expect((await connect().api.household.$get()).status).toBe(401);
		expect((await connect('better-auth.session_token=forged').api.household.$get()).status).toBe(401);
	});

	it('answers 403 for a signed-in account that has no household yet', async () => {
		const { response } = await signUp('Alex');
		const client = connect(cookieOf(response));
		const reply = await client.api.household.$get();
		expect([reply.status, await reply.json()]).toEqual([403, { error: 'Crée ou rejoins un foyer pour continuer.' }]);
	});
});

describe('cross-origin protection', () => {
	it('refuses a cookie sign-in from an untrusted origin', async () => {
		const { response, email } = await signUp('Alex');
		const cookie = response.headers.get('set-cookie') ?? '';

		const reply = await fetchApi(`${ORIGIN}/api/auth/sign-in/email`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				Cookie: cookie,
				Origin: 'https://evil.example',
				'cf-connecting-ip': testIp
			},
			body: JSON.stringify({ email, password })
		});
		expect(reply.status).toBe(403);
	});
});

describe('auth failures beyond the known codes', () => {
	it('answers the generic French message for an auth error it does not know', async () => {
		const response = await post('/api/auth/sign-out', { callbackURL: 42 });
		expect([response.status, await response.json()]).toEqual([
			400,
			{ error: 'Ça a coincé de notre côté. Réessaie dans un instant.' }
		]);
	});

	it('refuses a sign-in from an untrusted origin', async () => {
		const response = await post(
			'/api/auth/sign-in/email',
			{ email: uniqueEmail('Alex'), password },
			{ Origin: 'https://evil.example' }
		);
		expect([response.status, await response.json()]).toEqual([
			403,
			{ error: 'Requête refusée. Réessaie depuis l’app.' }
		]);
	});

	it('refuses a cross-site navigation login even from a trusted origin', async () => {
		const response = await post(
			'/api/auth/sign-in/email',
			{ email: uniqueEmail('Alex'), password },
			{
				Origin: 'https://homequest.kyufondation.workers.dev',
				'Sec-Fetch-Site': 'cross-site',
				'Sec-Fetch-Mode': 'navigate'
			}
		);
		expect([response.status, await response.json()]).toEqual([
			403,
			{ error: 'Requête refusée. Réessaie depuis l’app.' }
		]);
	});
});

describe('the auth secret', () => {
	it('fails closed with the generic message when the secret is missing outside dev', async () => {
		vi.stubEnv('DEV', false);

		const response = await app.request(`${ORIGIN}/api/auth/get-session`, {}, { ...env, BETTER_AUTH_SECRET: '' });

		expect([response.status, await response.json()]).toEqual([
			500,
			{ error: 'Ça a coincé de notre côté. Réessaie dans un instant.' }
		]);
	});

	it('falls back to the dev secret when none is configured in dev', async () => {
		const response = await app.request(`${ORIGIN}/api/auth/get-session`, {}, { ...env, BETTER_AUTH_SECRET: '' });
		expect(response.status).toBe(200);
	});
});

describe('withFrenchErrors', () => {
	it('leaves a successful answer untouched', async () => {
		const response = new Response(JSON.stringify({ user: { id: 'u' } }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' }
		});
		expect(await withFrenchErrors(response)).toBe(response);
	});

	it('leaves a non-JSON error answer untouched', async () => {
		const response = new Response('<html>oops</html>', { status: 500, headers: { 'Content-Type': 'text/html' } });
		expect(await withFrenchErrors(response)).toBe(response);
	});

	it('answers the generic message when a JSON error body cannot be read', async () => {
		const response = new Response('not json', { status: 400, headers: { 'Content-Type': 'application/json' } });
		expect(await (await withFrenchErrors(response)).json()).toEqual({
			error: 'Ça a coincé de notre côté. Réessaie dans un instant.'
		});
	});
});

describe('hideSessionToken', () => {
	it('removes the token from the body and the session, keeping the rest and the cookie', async () => {
		const response = new Response(
			JSON.stringify({ token: 't', session: { token: 's', user: { id: 'u' } }, user: { id: 'u' } }),
			{
				status: 200,
				headers: { 'Content-Type': 'application/json', 'set-cookie': 'better-auth.session_token=abc; HttpOnly' }
			}
		);
		const hidden = await hideSessionToken(response);
		expect(hidden.headers.get('set-cookie')).toContain('session_token');
		expect(await hidden.json()).toEqual({ session: { user: { id: 'u' } }, user: { id: 'u' } });
	});

	it('leaves a non-JSON body untouched', async () => {
		const response = new Response('plain text', { status: 200, headers: { 'Content-Type': 'text/plain' } });
		expect(await (await hideSessionToken(response)).text()).toBe('plain text');
	});
});
