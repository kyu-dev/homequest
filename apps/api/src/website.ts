import { inviteHeadline, inviteParam } from '@homequest/domain';
import { Hono } from 'hono';
import { html } from 'hono/html';
import { describeInvite } from './features/invites/service.ts';
import type { Bindings } from './lib/bindings.ts';
import { openDb } from './lib/db/index.ts';
import { validate } from './lib/validate.ts';

const PITCH = 'Partagez les tâches de la maison, remplissez la cagnotte à deux, puis faites-vous plaisir.';

export const website = new Hono<{ Bindings: Bindings }>();

website.get('/join/:token', validate('param', inviteParam), async (c) => {
	const { origin } = new URL(c.req.url);
	const [page, invite] = await Promise.all([
		c.env.ASSETS.fetch(origin),
		describeInvite(openDb(c.env.DB), c.req.valid('param').token, null)
	]);

	const response = new Response(page.body, page);
	response.headers.set('Cache-Control', 'no-store');
	response.headers.set('Referrer-Policy', 'no-referrer');
	response.headers.set('X-Robots-Tag', 'noindex');
	if (!invite) return response;

	const preview = html`<meta property="og:title" content="${inviteHeadline(invite)}" />
		<meta property="og:description" content="${PITCH}" />
		<meta property="og:image" content="${origin}/icons/${invite.memberMascot}-any-512.png" />`;
	return new HTMLRewriter()
		.on('head', { element: (head) => void head.append(String(preview), { html: true }) })
		.transform(response);
});

website.get('*', (c) => {
	const isFile = c.req.path.includes('.');
	return isFile
		? c.text('Not found', 404, { 'Cache-Control': 'no-store' })
		: c.env.ASSETS.fetch(new URL(c.req.url).origin);
});
