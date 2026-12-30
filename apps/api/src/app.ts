import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { authRoutes } from './features/auth/routes.ts';
import { boostRoutes } from './features/boosts/routes.ts';
import { historyRoutes } from './features/history/routes.ts';
import { householdRoutes } from './features/household/routes.ts';
import { inviteRoutes } from './features/invites/routes.ts';
import { questRoutes } from './features/quests/routes.ts';
import { rewardRoutes } from './features/rewards/routes.ts';
import { taskRoutes } from './features/tasks/routes.ts';
import { UNEXPECTED_ERROR } from './lib/messages.ts';
import { corsOrigins } from './lib/origins.ts';
import { csrfGuard, readAccess } from './middleware/access.ts';
import type { AppEnv } from './middleware/context.ts';

export const app = new Hono<AppEnv>()
	.use(
		'/api/*',
		cors({
			origin: corsOrigins,
			credentials: true,
			allowHeaders: ['Authorization', 'Content-Type'],
			exposeHeaders: ['set-auth-token'],
			maxAge: 86_400
		})
	)
	.use('/api/*', csrfGuard)
	.use('/api/*', readAccess)
	.route('/api/auth', authRoutes)
	.route('/api/invites', inviteRoutes)
	.route('/api/household', householdRoutes)
	.route('/api/tasks', taskRoutes)
	.route('/api/rewards/quests', questRoutes)
	.route('/api/rewards', rewardRoutes)
	.route('/api/boosts', boostRoutes)
	.route('/api/history', historyRoutes)
	.notFound((c) => c.json({ error: 'Introuvable.' }, 404))
	.onError((error, c) => {
		if (error instanceof HTTPException) return c.json({ error: error.message }, error.status);
		console.error(error);
		return c.json({ error: UNEXPECTED_ERROR }, 500);
	});

export type AppType = typeof app;
