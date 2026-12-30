import { signInInput, signUpInput } from '@homequest/domain';
import { Hono } from 'hono';
import { validate } from '../../lib/validate.ts';
import type { AppEnv } from '../../middleware/context.ts';
import { answerAuth } from './service.ts';

export const authRoutes = new Hono<AppEnv>()
	.post('/sign-up/email', validate('json', signUpInput), (c) => answerAuth(c, c.req.valid('json')))
	.post('/sign-in/email', validate('json', signInInput), (c) => answerAuth(c, c.req.valid('json')))
	.post('/sign-out', (c) => answerAuth(c))
	.get('/get-session', (c) => answerAuth(c));
