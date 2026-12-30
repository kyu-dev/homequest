import { boostInput, idParam } from '@homequest/domain';
import { Hono } from 'hono';
import { listActiveBoosts } from '../../lib/db/boosts.ts';
import { validate } from '../../lib/validate.ts';
import { requireHousehold } from '../../middleware/access.ts';
import type { HouseholdEnv } from '../../middleware/context.ts';
import { createBoost, stopBoost } from './service.ts';

export const boostRoutes = new Hono<HouseholdEnv>()
	.use(requireHousehold)
	.get('/', async (c) => c.json({ boosts: await listActiveBoosts(c.get('db'), c.get('household').id, Date.now()) }))
	.post('/', validate('json', boostInput), async (c) =>
		c.json(await createBoost(c.get('db'), c.get('household').id, c.req.valid('json')), 201)
	)
	.delete('/:id', validate('param', idParam), async (c) => {
		await stopBoost(c.get('db'), c.get('household').id, c.req.valid('param').id);
		return c.json({ stopped: true });
	});
