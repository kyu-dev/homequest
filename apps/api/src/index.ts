import type { ExportedHandler } from '@cloudflare/workers-types';
import { app } from './app.ts';
import { runQuestClock } from './features/quests/clock.ts';
import type { Bindings } from './lib/bindings.ts';
import { openDb } from './lib/db/index.ts';
import { website } from './website.ts';

export default {
	fetch(request, env, context) {
		const { pathname } = new URL(request.url);
		return pathname.startsWith('/api/') ? app.fetch(request, env, context) : website.fetch(request, env, context);
	},
	scheduled(_controller, env) {
		return runQuestClock(openDb(env.DB), { now: new Date(), random: Math.random });
	}
} satisfies ExportedHandler<Bindings>;
