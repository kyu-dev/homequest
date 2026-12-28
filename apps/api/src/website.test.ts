import { env } from 'cloudflare:workers';
import { expect, it } from 'vitest';
import { openHousehold } from '../test/household.ts';
import { website } from './website.ts';

const spa = '<!doctype html><html><head><title>HomeQuest</title></head><body></body></html>';
const ASSETS = { ...env.ASSETS, fetch: async () => new Response(spa, { headers: { 'Content-Type': 'text/html' } }) };

const visit = (path: string) => website.request(`https://homequest.test${path}`, {}, { ...env, ASSETS });
const open = (token: string) => visit(`/join/${token}`);

it('shows who invites in the link preview, with escaped names', async () => {
	const { alex, sam } = await openHousehold({ names: ['Alex "<script>', 'Sam'] });
	const { token } = await (await alex.client.api.auth.account.invites.$post({ json: { memberId: sam.id } })).json();

	const response = await open(token);
	const page = await response.text();

	expect(page).toContain('content="Te revoilà, Sam"');
	expect(page).toContain('content="https://homequest.test/icons/mousse-any-512.png"');
	expect(response.headers.get('Referrer-Policy')).toBe('no-referrer');

	const { id } = await (await alex.client.api.household.members.$post({ json: { name: 'Lou' } })).json();
	const invite = await (await alex.client.api.auth.account.invites.$post({ json: { memberId: id } })).json();
	const preview = await (await open(invite.token)).text();
	expect(preview).toContain('content="Alex &quot;&lt;script&gt; t’attend dans « La cabane »"');
	expect(preview).not.toContain('<script>');
});

it('serves the plain app when the link is dead', async () => {
	const response = await open('unknown');
	expect(response.status).toBe(200);
	expect(await response.text()).toBe(spa);
});

it('opens the app on any screen address', async () => {
	expect(await (await visit('/tasks/new')).text()).toBe(spa);
});

it.each(['/_app/immutable/chunks/gone.js', '/icons/gone.png', '/.well-known/apple-app-site-association'])(
	'never answers the missing file %s with the app page',
	async (path) => {
		expect((await visit(path)).status).toBe(404);
	}
);
