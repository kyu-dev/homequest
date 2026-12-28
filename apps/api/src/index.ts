import type { ExportedHandler } from '@cloudflare/workers-types';
import { app } from './app.ts';
import type { Bindings } from './lib/bindings.ts';
import { website } from './website.ts';

export default {
	fetch(request, env, context) {
		const { pathname } = new URL(request.url);
		return pathname.startsWith('/api/') ? app.fetch(request, env, context) : website.fetch(request, env, context);
	}
} satisfies ExportedHandler<Bindings>;
