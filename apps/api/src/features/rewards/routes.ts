import { idParam, questInput, questStepInput, redemptionInput, rewardInput, rewardPinInput } from '@homequest/domain';
import { Hono } from 'hono';
import { validate } from '../../lib/validate.ts';
import { requireHousehold } from '../../middleware/access.ts';
import type { HouseholdEnv } from '../../middleware/context.ts';
import {
	advanceQuest,
	createQuest,
	createReward,
	deleteQuest,
	deleteReward,
	pinReward,
	readPinnedReward,
	readPot,
	readReward,
	redeemReward,
	updateReward
} from './service.ts';

export const rewardRoutes = new Hono<HouseholdEnv>()
	.use(requireHousehold)
	.get('/', async (c) => c.json(await readPot(c.get('db'), c.get('household'))))
	.get('/pinned', async (c) => c.json({ reward: await readPinnedReward(c.get('db'), c.get('household').id) }))
	.get('/:id', validate('param', idParam), async (c) =>
		c.json({ reward: await readReward(c.get('db'), c.get('household').id, c.req.valid('param').id) })
	)
	.post('/', validate('json', rewardInput), async (c) =>
		c.json(await createReward(c.get('db'), c.get('household').id, c.req.valid('json')), 201)
	)
	.put('/:id', validate('param', idParam), validate('json', rewardInput), async (c) => {
		await updateReward(c.get('db'), c.get('household').id, c.req.valid('param').id, c.req.valid('json'));
		return c.json({ updated: true });
	})
	.delete('/:id', validate('param', idParam), async (c) => {
		await deleteReward(c.get('db'), c.get('household').id, c.req.valid('param').id);
		return c.json({ deleted: true });
	})
	.put('/:id/pin', validate('param', idParam), validate('json', rewardPinInput), async (c) => {
		const { pinned } = c.req.valid('json');
		await pinReward(c.get('db'), c.get('household').id, c.req.valid('param').id, pinned);
		return c.json({ pinned });
	})
	.post('/:id/redeem', validate('param', idParam), validate('json', redemptionInput), async (c) =>
		c.json(
			await redeemReward(
				c.get('db'),
				c.get('household'),
				c.get('member'),
				c.req.valid('param').id,
				c.req.valid('json').lastRedemptionId
			)
		)
	)
	.post('/quests', validate('json', questInput), async (c) =>
		c.json(await createQuest(c.get('db'), c.get('household').id, c.req.valid('json')), 201)
	)
	.post('/quests/:id/advance', validate('param', idParam), validate('json', questStepInput), async (c) =>
		c.json(
			await advanceQuest(c.get('db'), c.get('household').id, c.req.valid('param').id, c.req.valid('json').currentCount)
		)
	)
	.delete('/quests/:id', validate('param', idParam), async (c) => {
		await deleteQuest(c.get('db'), c.get('household').id, c.req.valid('param').id);
		return c.json({ deleted: true });
	});
