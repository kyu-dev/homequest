import { signInInput, signUpInput } from '@homequest/domain';
import { Hono } from 'hono';
import { validate } from '../../lib/validate.ts';
import type { AppEnv } from '../../middleware/context.ts';
import { handleAuth } from './service.ts';

export const authRoutes = new Hono<AppEnv>()
	.post('/sign-up/email', validate('json', signUpInput), (c) => handleAuth(c, c.req.valid('json')))
	.post('/sign-in/email', validate('json', signInInput), (c) => handleAuth(c, c.req.valid('json')))
	.post('/sign-out', (c) => handleAuth(c))
	.get('/get-session', (c) => handleAuth(c));
