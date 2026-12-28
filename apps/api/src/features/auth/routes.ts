import {
	acceptInviteInput,
	createHouseholdInput,
	deviceReviewInput,
	idParam,
	inviteInput,
	inviteParam,
	passkeyRequestInput,
	passphraseInput,
	protectInput,
	signInInput
} from '@homequest/domain';
import { Hono, type Context } from 'hono';
import { relyingParty } from '../../lib/origins.ts';
import { sessionSecret } from '../../lib/session.ts';
import { validate } from '../../lib/validate.ts';
import { requireHousehold, requireMember } from '../../middleware/access.ts';
import type { AppEnv, HouseholdEnv, MemberEnv } from '../../middleware/context.ts';
import {
	acceptInvite,
	createHousehold,
	createInvite,
	describeInvite,
	listDevicesToReview,
	listOpenProfiles,
	openProfile,
	protectMember,
	reviewDevice,
	signIn,
	signInWithPassphrase,
	startPasskey
} from './service.ts';

function readContext<E extends AppEnv>(c: Context<E>) {
	return { db: c.get('db'), secret: sessionSecret(c.env), party: relyingParty(c.req.url) };
}

const publicRoutes = new Hono<AppEnv>()
	.post('/passkey', validate('json', passkeyRequestInput), async (c) =>
		c.json(await startPasskey(readContext(c), c.get('access'), c.req.valid('json')))
	)
	.post('/households', validate('json', createHouseholdInput), async (c) => {
		const { household, ...registration } = c.req.valid('json');
		return c.json({ token: await createHousehold(readContext(c), registration, household) }, 201);
	})
	.post('/session', validate('json', signInInput), async (c) => {
		const { ceremony, credential } = c.req.valid('json');
		return c.json({ token: await signIn(readContext(c), ceremony, credential) });
	})
	.post('/session/passphrase', validate('json', passphraseInput), async (c) => {
		const { householdName, passphrase } = c.req.valid('json');
		return c.json({ token: await signInWithPassphrase(readContext(c), householdName, passphrase) });
	})
	.get('/invites/:token', validate('param', inviteParam), async (c) =>
		c.json({ invite: await describeInvite(c.get('db'), c.req.valid('param').token, c.get('access')) })
	)
	.post('/invites/:token/accept', validate('param', inviteParam), validate('json', acceptInviteInput), async (c) => {
		const { profile, ...registration } = c.req.valid('json');
		return c.json({
			token: await acceptInvite(readContext(c), c.get('access'), c.req.valid('param').token, registration, profile)
		});
	});

const profileRoutes = new Hono<HouseholdEnv>()
	.use(requireHousehold)
	.get('/', async (c) =>
		c.json({
			householdName: c.get('household').name,
			members: await listOpenProfiles(c.get('db'), c.get('household').id),
			isSignedIn: Boolean(c.get('access')?.member)
		})
	)
	.post('/:id', validate('param', idParam), async (c) =>
		c.json({ token: await openProfile(readContext(c), c.get('household').id, c.req.valid('param').id) })
	);

const memberRoutes = new Hono<MemberEnv>()
	.use(requireMember)
	.post('/protect', validate('json', protectInput), async (c) =>
		c.json({ token: await protectMember(readContext(c), c.get('member'), c.get('passkeyId'), c.req.valid('json')) })
	)
	.post('/invites', validate('json', inviteInput), async (c) =>
		c.json(await createInvite(c.get('db'), c.get('household'), c.get('member'), c.req.valid('json').memberId), 201)
	)
	.get('/devices', async (c) =>
		c.json({ devices: await listDevicesToReview(c.get('db'), c.get('member').id, c.get('passkeyId')) })
	)
	.post('/devices/review', validate('json', deviceReviewInput), async (c) => {
		const { deviceId, verdict } = c.req.valid('json');
		await reviewDevice(c.get('db'), c.get('member').id, c.get('passkeyId'), deviceId, verdict);
		return c.json({ verdict });
	});

export const authRoutes = new Hono<AppEnv>()
	.route('/', publicRoutes)
	.route('/profiles', profileRoutes)
	.route('/account', memberRoutes);
