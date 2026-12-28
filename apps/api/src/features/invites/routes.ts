import { acceptInviteInput, inviteInput, inviteParam } from '@homequest/domain';
import { Hono } from 'hono';
import { validate } from '../../lib/validate.ts';
import { requireHousehold, requireSession } from '../../middleware/access.ts';
import type { AppEnv, HouseholdEnv } from '../../middleware/context.ts';
import { acceptInvite, createInvite, describeInvite } from './service.ts';

const publicRoutes = new Hono<AppEnv>()
	.get('/:token', validate('param', inviteParam), async (c) =>
		c.json({ invite: await describeInvite(c.get('db'), c.req.valid('param').token, c.get('access')) })
	)
	.post(
		'/:token/accept',
		requireSession,
		validate('param', inviteParam),
		validate('json', acceptInviteInput),
		async (c) => c.json(await acceptInvite(c.get('db'), c.get('user'), c.req.valid('param').token, c.req.valid('json')))
	);

const memberRoutes = new Hono<HouseholdEnv>()
	.use(requireHousehold)
	.post('/', validate('json', inviteInput), async (c) =>
		c.json(await createInvite(c.get('db'), c.get('household'), c.get('member'), c.req.valid('json').memberId), 201)
	);

export const inviteRoutes = new Hono<AppEnv>().route('/', publicRoutes).route('/', memberRoutes);
