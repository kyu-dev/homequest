import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { MAX_MEMBERS } from '@homequest/domain';
import { connect, db, openHousehold, signUpUser, type Client } from '../../../test/household.ts';
import { households, members, user } from '../../lib/db/schema.ts';

const read = async (client: Client) => (await client.api.household.$get()).json();
const add = (client: Client, name: string) => client.api.household.members.$post({ json: { name } });

it('shows the shared household to each member', async () => {
	const { alex, sam } = await openHousehold({ points: 42 });

	const view = await read(sam.client);

	expect(view.household).toEqual({
		name: 'La cabane',
		timezone: 'Europe/Paris',
		pointsBalance: 42,
		questPace: 'normal',
		streak: 0
	});
	expect(view.member).toMatchObject({ id: sam.id, name: 'Sam' });
	expect(view.members.map(({ id, hasAccount }) => [id, hasAccount])).toEqual([
		[alex.id, true],
		[sam.id, true]
	]);
});

it('lets each member change only their own name, color and mascot', async () => {
	const { alex, sam } = await openHousehold();

	await alex.client.api.household.me.$put({ json: { name: 'Alexis', color: '#F4B942' } });
	await alex.client.api.household.me.mascot.$put({ json: { mascot: 'octave' } });

	expect((await read(alex.client)).member).toEqual({ id: alex.id, name: 'Alexis', color: '#F4B942', mascot: 'octave' });
	expect((await read(sam.client)).member).toMatchObject({ name: 'Sam', mascot: 'mousse' });
});

it('refuses a color or a mascot that does not exist', async () => {
	const { alex } = await openHousehold();
	const invalid = { color: '#000000', mascot: 'dragon' } as unknown as { color: '#F4B942'; mascot: 'octave' };

	const color = await alex.client.api.household.me.$put({ json: { name: 'Alex', color: invalid.color } });
	const mascot = await alex.client.api.household.me.mascot.$put({ json: { mascot: invalid.mascot } });

	expect([color.status, await color.json()]).toEqual([400, { error: 'Couleur invalide.' }]);
	expect([mascot.status, await mascot.json()]).toEqual([400, { error: 'Choisis une mascotte.' }]);
});

describe('members', () => {
	it('join with their own look until the household is full', async () => {
		const { alex } = await openHousehold();
		for (let count = 2; count < MAX_MEMBERS; count++)
			expect((await add(alex.client, `Membre ${count}`)).status).toBe(201);

		expect((await add(alex.client, 'De trop')).status).toBe(409);
		const { members } = await read(alex.client);
		expect(members).toHaveLength(MAX_MEMBERS);
		expect(members[2]).toMatchObject({ name: 'Membre 2', hasAccount: false, mascot: 'tison' });
	});

	it('stops at six members even with two adds at the same moment', async () => {
		const { alex } = await openHousehold();
		for (let count = 2; count < MAX_MEMBERS - 1; count++)
			expect((await add(alex.client, `Membre ${count}`)).status).toBe(201);

		const replies = await Promise.all([add(alex.client, 'Un'), add(alex.client, 'Deux')]);

		expect(replies.map((response) => response.status).sort()).toEqual([201, 409]);
		expect((await read(alex.client)).members).toHaveLength(MAX_MEMBERS);
	});

	it('lose their household once removed, and cannot remove themselves', async () => {
		const { alex, sam } = await openHousehold();
		const remove = (id: string) => alex.client.api.household.members[':id'].$delete({ param: { id } });

		expect((await remove(alex.id)).status).toBe(409);
		expect((await remove(sam.id)).status).toBe(200);
		expect((await sam.client.api.household.$get()).status).toBe(403);
	});
});

describe('isolation between households', () => {
	it('keeps household B from removing a member of household A', async () => {
		const a = await openHousehold();
		const b = await openHousehold();

		expect((await b.alex.client.api.household.members[':id'].$delete({ param: { id: a.sam.id } })).status).toBe(404);

		expect((await read(a.alex.client)).members).toHaveLength(2);
		expect((await read(b.alex.client)).members.map(({ id }) => id)).toEqual([b.alex.id, b.sam.id]);
	});

	it('answers nothing without a session', async () => {
		expect((await connect().api.household.$get()).status).toBe(401);
	});
});

describe('creating a household', () => {
	const cabin = { name: 'La cabane', timezone: 'Europe/Paris', mascot: 'piou' as const, otherNames: ['Sam'] };

	it('opens it for the signed-in account and its creator', async () => {
		const guest = await signUpUser('Alex');
		const response = await guest.client.api.household.$post({ json: cabin });
		expect(response.status).toBe(201);

		const view = await read(guest.client);
		expect(view.household).toMatchObject({ name: 'La cabane', pointsBalance: 0 });
		expect(view.member).toMatchObject({ name: 'Alex', mascot: 'piou' });
		expect(view.members.map(({ name, hasAccount }) => [name, hasAccount])).toEqual([
			['Alex', true],
			['Sam', false]
		]);
	});

	it('refuses a second household for the same account', async () => {
		const { alex } = await openHousehold();
		const response = await alex.client.api.household.$post({ json: cabin });
		expect([response.status, await response.json()]).toEqual([409, { error: 'Tu es déjà dans un foyer.' }]);
	});

	it('answers 409 and keeps one household when two creations race', async () => {
		const guest = await signUpUser('Alex');
		const householdsBefore = await db.$count(households);

		const [first, second] = await Promise.all([
			guest.client.api.household.$post({ json: cabin }),
			guest.client.api.household.$post({ json: cabin })
		]);

		expect([first.status, second.status].sort()).toEqual([201, 409]);
		expect([await first.json(), await second.json()]).toContainEqual({ error: 'Tu es déjà dans un foyer.' });
		expect(await db.$count(households)).toBe(householdsBefore + 1);
		expect(await db.$count(members, eq(members.userId, guest.userId))).toBe(1);
	});

	it('needs a session', async () => {
		expect((await connect().api.household.$post({ json: cabin })).status).toBe(401);
	});
});

describe('the account link', () => {
	it('nulls the member link when the account is deleted, keeping the household', async () => {
		const { alex, id: householdId } = await openHousehold({ points: 42 });
		const member = await db.query.members.findFirst({ where: eq(members.id, alex.id) });
		const userId = member?.userId;
		expect(userId).toBeTypeOf('string');

		await db.delete(user).where(eq(user.id, userId ?? ''));

		const after = await db.query.members.findFirst({ where: eq(members.id, alex.id) });
		expect(after?.userId).toBeNull();
		expect(after?.name).toBe('Alex');
		const household = await db.query.households.findFirst({ where: eq(households.id, householdId) });
		expect(household).toMatchObject({ name: 'La cabane', pointsBalance: 42 });
	});
});
