import type { ExportedHandler } from '@cloudflare/workers-types';
import { app } from './app.ts';
import type { Bindings } from './lib/bindings.ts';
import { joinPage } from './join-page.ts';

export default {
	fetch(request, env, context) {
		const { pathname } = new URL(request.url);
		return pathname.startsWith('/join/') ? joinPage.fetch(request, env, context) : app.fetch(request, env, context);
	}
} satisfies ExportedHandler<Bindings>;
