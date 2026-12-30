import {
	completionInput,
	idParam,
	skipInput,
	taskActivityInput,
	taskInput,
	taskSharedInput,
	taskUpdateInput
} from '@homequest/domain';
import { Hono } from 'hono';
import { validate } from '../../lib/validate.ts';
import { requireHousehold } from '../../middleware/access.ts';
import type { HouseholdEnv } from '../../middleware/context.ts';
import { completeTask, undoCompletion } from './completions.ts';
import { planDay } from './day-plan.ts';
import { skipTask, unskipTask } from './skips.ts';
import { createTask, deleteTask, listTasks, readTask, setTaskActivity, setTaskShared, updateTask } from './tasks.ts';

export const taskRoutes = new Hono<HouseholdEnv>()
	.use(requireHousehold)
	.get('/', async (c) => c.json({ tasks: await listTasks(c.get('db'), c.get('household').id) }))
	.get('/today', async (c) => c.json(await planDay(c.get('db'), c.get('household'))))
	.get('/:id', validate('param', idParam), async (c) =>
		c.json({ task: await readTask(c.get('db'), c.get('household').id, c.req.valid('param').id) })
	)
	.post('/', validate('json', taskInput), async (c) =>
		c.json(await createTask(c.get('db'), c.get('household').id, c.req.valid('json')), 201)
	)
	.put('/:id', validate('param', idParam), validate('json', taskUpdateInput), async (c) => {
		await updateTask(c.get('db'), c.get('household').id, c.req.valid('param').id, c.req.valid('json'));
		return c.json({ updated: true });
	})
	.put('/:id/active', validate('param', idParam), validate('json', taskActivityInput), async (c) => {
		const { active } = c.req.valid('json');
		await setTaskActivity(c.get('db'), c.get('household'), c.req.valid('param').id, active);
		return c.json({ active });
	})
	.put('/:id/shared', validate('param', idParam), validate('json', taskSharedInput), async (c) => {
		const { shared } = c.req.valid('json');
		await setTaskShared(c.get('db'), c.get('household').id, c.req.valid('param').id, shared);
		return c.json({ shared });
	})
	.delete('/:id', validate('param', idParam), async (c) => {
		await deleteTask(c.get('db'), c.get('household').id, c.req.valid('param').id);
		return c.json({ deleted: true });
	})
	.post('/:id/complete', validate('param', idParam), validate('json', completionInput), async (c) =>
		c.json(
			await completeTask(c.get('db'), c.get('household'), c.get('member'), {
				taskId: c.req.valid('param').id,
				seenCompletionId: c.req.valid('json').lastCompletionId,
				seenDueOn: c.req.valid('json').seenDueOn
			})
		)
	)
	.post('/:id/skip', validate('param', idParam), validate('json', skipInput), async (c) =>
		c.json(await skipTask(c.get('db'), c.get('household'), c.req.valid('param').id, c.req.valid('json')))
	)
	.delete('/:id/skip', validate('param', idParam), async (c) => {
		await unskipTask(c.get('db'), c.get('household'), c.req.valid('param').id);
		return c.json({ unskipped: true });
	})
	.delete('/completions/:id', validate('param', idParam), async (c) => {
		await undoCompletion(c.get('db'), c.get('household'), c.req.valid('param').id);
		return c.json({ undone: true });
	});
