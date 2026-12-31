import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { createAuth } from '../../lib/auth.ts';
import { app } from '../../app.ts';
import { cookieOf, fetchApi, openHousehold, ORIGIN, TRUSTED_ORIGIN } from '../../../test/household.ts';

const PRODUCTION_ORIGIN = 'https://homequest.kyufondation.workers.dev';
const STAGING_ORIGIN = 'https://homequest-staging.kyufondation.workers.dev';
const password = 'mot-de-passe-test';
const freshEmail = () => `web-${crypto.randomUUID()}@homequest.test`;

let testIp = '';
let ipSequence = 0;
beforeEach(() => {
	testIp = `10.1.0.${++ipSequence}`;
});

type CallOptions = {
	method?: string;
	body?: unknown;
	cookie?: string;
	origin?: string | null;
	referer?: string;
};
function call(path: string, { method = 'GET', body, cookie, origin = TRUSTED_ORIGIN, referer }: CallOptions = {}) {
	const headers: Record<string, string> = { 'cf-connecting-ip': testIp };
	if (origin) headers.Origin = origin;
	if (referer) headers.Referer = referer;
	if (cookie) headers.Cookie = cookie;
	if (body !== undefined) headers['Content-Type'] = 'application/json';
	return fetchApi(`${ORIGIN}${path}`, {
		method,
		headers,
		...(body !== undefined ? { body: JSON.stringify(body) } : {})
	});
}

async function signUpWeb(name: string) {
	const email = freshEmail();
	const response = await call('/api/auth/sign-up/email', { method: 'POST', body: { name, email, password } });
	expect(response.status).toBe(200);
	return { email, cookie: cookieOf(response) };
}

describe('session cookie attributes', () => {
	it('is HttpOnly, SameSite=Lax and Secure on HTTPS', async () => {
		const auth = createAuth({ ...env, BETTER_AUTH_URL: PRODUCTION_ORIGIN });
		const response = await auth.api.signUpEmail({
			body: { name: 'Alex', email: freshEmail(), password },
			headers: new Headers(),
			asResponse: true
		});
		const cookie = response.headers.getSetCookie().find((value) => value.includes('session_token')) ?? '';
		expect(cookie).toContain('__Secure-better-auth.session_token');
		expect(cookie).toContain('HttpOnly');
		expect(cookie).toContain('SameSite=Lax');
		expect(cookie).toContain('Secure');
	});

	it('stays usable over plain HTTP in dev, without Secure', async () => {
		const auth = createAuth({ ...env, BETTER_AUTH_URL: 'http://localhost:8787' });
		const response = await auth.api.signUpEmail({
			body: { name: 'Alex', email: freshEmail(), password },
			headers: new Headers(),
			asResponse: true
		});
		const cookie = response.headers.getSetCookie().find((value) => value.includes('session_token')) ?? '';
		expect(cookie).toContain('better-auth.session_token');
		expect(cookie).toContain('HttpOnly');
		expect(cookie).toContain('SameSite=Lax');
		expect(cookie).not.toContain('Secure');
	});
});

// set-auth-token only comes from the bearer plugin, which is gone: these assertions guard against it coming back.
describe('web responses never expose the session token', () => {
	it('strips the token from sign-up headers and body, keeping the cookie', async () => {
		const response = await call('/api/auth/sign-up/email', {
			method: 'POST',
			body: { name: 'Alex', email: freshEmail(), password }
		});
		expect(response.status).toBe(200);
		expect(response.headers.get('set-auth-token')).toBeNull();
		expect(response.headers.getSetCookie().some((cookie) => cookie.includes('session_token'))).toBe(true);
		const body = (await response.json()) as Record<string, unknown>;
		expect(body.token).toBeUndefined();
		expect(body.user).toBeTruthy();
	});

	it('strips the token from sign-in headers and body', async () => {
		const { email } = await signUpWeb('Alex');
		const response = await call('/api/auth/sign-in/email', { method: 'POST', body: { email, password } });
		expect(response.status).toBe(200);
		expect(response.headers.get('set-auth-token')).toBeNull();
		const body = (await response.json()) as Record<string, unknown>;
		expect(body.token).toBeUndefined();
	});

	it('strips the token from get-session headers and body', async () => {
		const { cookie } = await signUpWeb('Alex');
		const response = await call('/api/auth/get-session', { cookie });
		expect(response.headers.get('set-auth-token')).toBeNull();
		const body = (await response.json()) as { session?: Record<string, unknown>; user?: unknown };
		expect(body.session?.token).toBeUndefined();
		expect(body.user).toBeTruthy();
	});

	it('strips the token from sign-out headers and body', async () => {
		const { cookie } = await signUpWeb('Alex');
		const response = await call('/api/auth/sign-out', { method: 'POST', cookie, body: {} });
		expect(response.status).toBe(200);
		expect(response.headers.get('set-auth-token')).toBeNull();
		expect(JSON.stringify(await response.json())).not.toContain('token');
	});
});

describe('the web cookie session, end to end', () => {
	it('signs up, creates a household, reads it and signs out', async () => {
		const { email, cookie } = await signUpWeb('Alex');

		const session = (await (await call('/api/auth/get-session', { cookie })).json()) as { user: { email: string } };
		expect(session.user.email).toBe(email);

		const created = await call('/api/household', {
			method: 'POST',
			cookie,
			body: { name: 'La cabane', timezone: 'Europe/Paris', mascot: 'piou', otherNames: ['Sam'] }
		});
		expect(created.status).toBe(201);

		const home = await (await call('/api/household', { cookie })).json();
		expect(home).toMatchObject({ household: { name: 'La cabane' }, member: { name: 'Alex' } });

		const out = await call('/api/auth/sign-out', { method: 'POST', cookie, body: {} });
		expect(out.status).toBe(200);
		expect(await (await call('/api/auth/get-session', { cookie })).json()).toBeNull();
		expect((await call('/api/household', { cookie })).status).toBe(401);
	});

	it('joins a household through an invite with the cookie', async () => {
		const { alex } = await openHousehold();
		const { id } = await (await alex.client.api.household.members.$post({ json: { name: 'Lou' } })).json();
		const { token } = await (await alex.client.api.invites.$post({ json: { memberId: id } })).json();

		const { cookie } = await signUpWeb('Samuel');
		const accepted = await call(`/api/invites/${token}/accept`, {
			method: 'POST',
			cookie,
			body: { profile: { name: 'Samuel', mascot: 'bzou' } }
		});
		expect(accepted.status).toBe(200);

		const home = await (await call('/api/household', { cookie })).json();
		expect(home).toMatchObject({ household: { name: 'La cabane' }, member: { id, name: 'Samuel', mascot: 'bzou' } });
	});
});

describe('CSRF on cookie-authenticated writes', () => {
	const webHousehold = async () => {
		const { cookie } = await signUpWeb('Alex');
		await call('/api/household', {
			method: 'POST',
			cookie,
			body: { name: 'La cabane', timezone: 'UTC', mascot: 'piou', otherNames: [] }
		});
		return cookie;
	};
	const profile = { name: 'Alexis', color: '#58A57B' };

	it('refuses a write from an untrusted origin and accepts a trusted one', async () => {
		const { cookie } = await signUpWeb('Alex');
		await call('/api/household', {
			method: 'POST',
			cookie,
			body: { name: 'La cabane', timezone: 'UTC', mascot: 'piou', otherNames: [] }
		});

		const evil = await call('/api/household/me', {
			method: 'PUT',
			cookie,
			origin: 'https://evil.example',
			body: { name: 'Pirate', color: '#58A57B' }
		});
		expect(evil.status).toBe(403);

		const trusted = await call('/api/household/me', {
			method: 'PUT',
			cookie,
			body: { name: 'Alexis', color: '#58A57B' }
		});
		expect(trusted.status).toBe(200);
		const home = (await (await call('/api/household', { cookie })).json()) as { member: { name: string } };
		expect(home.member.name).toBe('Alexis');
	});

	it.each([
		[PRODUCTION_ORIGIN, STAGING_ORIGIN],
		[STAGING_ORIGIN, PRODUCTION_ORIGIN]
	])('refuses a cookie write on %s coming from %s', async (baseURL, otherOrigin) => {
		const cookie = await webHousehold();
		const write = (origin: string) =>
			app.request(
				`${baseURL}/api/household/me`,
				{
					method: 'PUT',
					headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: origin },
					body: JSON.stringify(profile)
				},
				{ ...env, BETTER_AUTH_URL: baseURL }
			);

		expect((await write(otherOrigin)).status).toBe(403);
		expect((await write(baseURL)).status).not.toBe(403);
	});

	it('refuses a cookie write with neither Origin nor Referer', async () => {
		const cookie = await webHousehold();

		const response = await call('/api/household/me', { method: 'PUT', cookie, origin: null, body: profile });

		expect(response.status).toBe(403);
		expect(await response.json()).toEqual({ error: 'Requête refusée. Réessaie depuis l’app.' });
	});

	it('accepts a cookie write whose trusted Referer stands in for Origin', async () => {
		const cookie = await webHousehold();

		const response = await call('/api/household/me', {
			method: 'PUT',
			cookie,
			origin: null,
			referer: `${TRUSTED_ORIGIN}/tasks`,
			body: profile
		});

		expect(response.status).toBe(200);
		const home = (await (await call('/api/household', { cookie })).json()) as { member: { name: string } };
		expect(home.member.name).toBe('Alexis');
	});

	it('refuses a cookie write whose Referer is untrusted', async () => {
		const cookie = await webHousehold();

		const response = await call('/api/household/me', {
			method: 'PUT',
			cookie,
			origin: null,
			referer: 'https://evil.example/attack',
			body: profile
		});

		expect(response.status).toBe(403);
		expect(await response.json()).toEqual({ error: 'Requête refusée. Réessaie depuis l’app.' });
	});
});
