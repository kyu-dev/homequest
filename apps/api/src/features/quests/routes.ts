import { questPaceInput } from '@homequest/domain';
import { Hono } from 'hono';
import { validate } from '../../lib/validate.ts';
import { requireHousehold } from '../../middleware/access.ts';
import type { HouseholdEnv } from '../../middleware/context.ts';
import { changeQuestPace } from './schedule.ts';

export const questRoutes = new Hono<HouseholdEnv>()
	.use(requireHousehold)
	.put('/pace', validate('json', questPaceInput), async (c) => {
		const { pace } = c.req.valid('json');
		await changeQuestPace(c.get('db'), c.get('household'), pace, Math.random);
		return c.json({ pace });
	});
