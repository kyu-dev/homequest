import { Hono } from 'hono';
import { requireHousehold } from '../../middleware/access.ts';
import type { HouseholdEnv } from '../../middleware/context.ts';
import { readHistory } from './service.ts';

export const historyRoutes = new Hono<HouseholdEnv>()
	.use(requireHousehold)
	.get('/', async (c) => c.json(await readHistory(c.get('db'), c.get('household'))));
