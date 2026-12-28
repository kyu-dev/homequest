import { idParam, mascotInput, newMemberInput, profileInput } from '@homequest/domain';
import { Hono } from 'hono';
import { validate } from '../../lib/validate.ts';
import { requireMember } from '../../middleware/access.ts';
import type { MemberEnv } from '../../middleware/context.ts';
import { addMember, changeMascot, readHousehold, removeMember, updateProfile } from './service.ts';

export const householdRoutes = new Hono<MemberEnv>()
	.use(requireMember)
	.get('/', async (c) =>
		c.json(await readHousehold(c.get('db'), c.get('household'), c.get('member'), c.get('passkeyId')))
	)
	.put('/me', validate('json', profileInput), async (c) => {
		await updateProfile(c.get('db'), c.get('member').id, c.req.valid('json'));
		return c.json({ updated: true });
	})
	.put('/me/mascot', validate('json', mascotInput), async (c) => {
		const { mascot } = c.req.valid('json');
		await changeMascot(c.get('db'), c.get('member').id, mascot);
		return c.json({ mascot });
	})
	.post('/members', validate('json', newMemberInput), async (c) =>
		c.json(await addMember(c.get('db'), c.get('household').id, c.req.valid('json').name), 201)
	)
	.delete('/members/:id', validate('param', idParam), async (c) => {
		await removeMember(c.get('db'), c.get('household').id, c.get('member').id, c.req.valid('param').id);
		return c.json({ deleted: true });
	});
