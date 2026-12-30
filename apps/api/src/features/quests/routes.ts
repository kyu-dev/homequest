import { idParam, questInput, questStepInput } from '@homequest/domain';
import { Hono } from 'hono';
import { validate } from '../../lib/validate.ts';
import { requireHousehold } from '../../middleware/access.ts';
import type { HouseholdEnv } from '../../middleware/context.ts';
import { advanceQuest, createQuest, deleteQuest } from './service.ts';

export const questRoutes = new Hono<HouseholdEnv>()
	.use(requireHousehold)
	.post('/', validate('json', questInput), async (c) =>
		c.json(await createQuest(c.get('db'), c.get('household').id, c.req.valid('json')), 201)
	)
	.post('/:id/advance', validate('param', idParam), validate('json', questStepInput), async (c) =>
		c.json(
			await advanceQuest(c.get('db'), c.get('household').id, c.req.valid('param').id, c.req.valid('json').currentCount)
		)
	)
	.delete('/:id', validate('param', idParam), async (c) => {
		await deleteQuest(c.get('db'), c.get('household').id, c.req.valid('param').id);
		return c.json({ deleted: true });
	});
