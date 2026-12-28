import { Hono } from 'hono';
import { requireMember } from '../../middleware/access.ts';
import type { MemberEnv } from '../../middleware/context.ts';
import { readHistory } from './service.ts';

export const historyRoutes = new Hono<MemberEnv>()
	.use(requireMember)
	.get('/', async (c) => c.json(await readHistory(c.get('db'), c.get('household'))));
