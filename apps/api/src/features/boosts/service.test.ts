import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import type { BoostInput, TaskInput } from '@homequest/domain';
import { connect, db, dishes, openHousehold, type Client } from '../../../test/household.ts';
import { taskCompletions } from '../../lib/db/schema.ts';

const TUESDAY_NOON = new Date('2026-03-10T11:00:00Z');
const HOUR_MS = 60 * 60 * 1000;
const SIX_PM = TUESDAY_NOON.getTime() + 6 * HOUR_MS;

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: TUESDAY_NOON });
});

afterEach(() => {
	vi.useRealTimers();
});

const rush: BoostInput = { title: 'Avant 18 h', icon: 'flame', multiplier: 2, room: null, endsAt: SIX_PM };

async function addBoost(client: Client, changes: Partial<BoostInput> = {}) {
	const response = await client.api.boosts.$post({ json: { ...rush, ...changes } });
	expect(response.status).toBe(201);
	return (await response.json()).id;
}

async function addTask(client: Client, changes: Partial<TaskInput> = {}) {
	return (await (await client.api.tasks.$post({ json: { ...dishes, ...changes } })).json()).id;
}

const complete = (client: Client, id: string, lastCompletionId: string | null = null) =>
	client.api.tasks[':id'].complete.$post({ param: { id }, json: { lastCompletionId } });
const undo = (client: Client, id: string) => client.api.tasks.completions[':id'].$delete({ param: { id } });
const readDay = async (client: Client) => (await client.api.tasks.today.$get()).json();
const listBoosts = async (client: Client) => (await (await client.api.boosts.$get()).json()).boosts;

describe('a timed bonus', () => {
	it('multiplies the points of a task done inside the window and shows on the home data', async () => {
		const { alex, readPot } = await openHousehold();
		const task = await addTask(alex.client);
		const boost = await addBoost(alex.client);

		const day = await readDay(alex.client);
		expect(day.boosts).toMatchObject([{ id: boost, multiplier: 2, room: null, endsAt: SIX_PM }]);
		expect(day.dueToday[0]).toMatchObject({ points: 10, boostMultiplier: 2, boostedPoints: 20 });

		expect(await (await complete(alex.client, task)).json()).toMatchObject({ points: 20, credited: true });

		expect(await readPot()).toBe(20);
		expect((await readDay(alex.client)).doneToday).toMatchObject([{ pointsAwarded: 20, multiplier: 2 }]);
		const history = await (await alex.client.api.history.$get()).json();
		expect(history.days[0]?.events).toMatchObject([{ kind: 'task', points: 20, multiplier: 2 }]);
		expect(history.weekly.pointsEarned).toBe(20);
	});

	it('gives the normal points once the window is over', async () => {
		const { alex, readPot } = await openHousehold();
		const task = await addTask(alex.client);
		await addBoost(alex.client);
		vi.setSystemTime(SIX_PM);

		expect(await listBoosts(alex.client)).toEqual([]);
		expect((await readDay(alex.client)).boosts).toEqual([]);
		expect(await (await complete(alex.client, task)).json()).toMatchObject({ points: 10 });
		expect(await readPot()).toBe(10);
	});

	it('only boosts the room it is limited to', async () => {
		const { alex, readPot } = await openHousehold();
		const kitchen = await addTask(alex.client, { room: 'Cuisine' });
		const lounge = await addTask(alex.client, { title: 'Aspirateur', room: 'Salon' });
		await addBoost(alex.client, { room: 'Cuisine', multiplier: 3 });

		expect(await (await complete(alex.client, lounge)).json()).toMatchObject({ points: 10 });
		expect(await (await complete(alex.client, kitchen)).json()).toMatchObject({ points: 30 });
		expect(await readPot()).toBe(40);
	});

	it('never stacks two bonuses: the highest multiplier applies', async () => {
		const { alex } = await openHousehold();
		const task = await addTask(alex.client);
		await addBoost(alex.client, { multiplier: 2 });
		await addBoost(alex.client, { title: 'Super', multiplier: 3 });

		expect(await (await complete(alex.client, task)).json()).toMatchObject({ points: 30 });
	});

	it('credits once and exactly the boosted points when both partners tick at the same moment', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const task = await addTask(alex.client, { points: 20 });
		await addBoost(alex.client, { multiplier: 3 });

		const replies = await Promise.all(
			[alex, sam, alex, sam].map(async ({ client }) => (await complete(client, task)).json())
		);

		expect(replies.filter((reply) => reply.credited)).toHaveLength(1);
		expect(replies.every((reply) => reply.points === 60)).toBe(true);
		expect(await readPot()).toBe(60);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, task))).toBe(1);
	});

	it('takes back exactly the credited points on undo, even after the bonus ended or was stopped', async () => {
		const { alex, readPot } = await openHousehold({ points: 7 });
		const task = await addTask(alex.client);
		const boost = await addBoost(alex.client);
		const { completionId } = await (await complete(alex.client, task)).json();
		expect(await readPot()).toBe(27);

		await alex.client.api.boosts[':id'].$delete({ param: { id: boost } });
		vi.setSystemTime(SIX_PM + HOUR_MS);
		expect((await undo(alex.client, completionId)).status).toBe(200);

		expect(await readPot()).toBe(7);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, task))).toBe(0);
	});

	it('takes the points back once when the undo is sent twice at the same moment', async () => {
		const { alex, sam, readPot } = await openHousehold({ points: 5 });
		const task = await addTask(alex.client);
		await addBoost(alex.client);
		const { completionId } = await (await complete(alex.client, task)).json();

		const replies = await Promise.all([undo(alex.client, completionId), undo(sam.client, completionId)]);

		expect(replies.map((reply) => reply.status).sort()).toContain(200);
		expect(await readPot()).toBe(5);
	});

	it('splits boosted points between participants of a shared task', async () => {
		const { alex, sam } = await openHousehold();
		const task = await addTask(alex.client, { shared: true });
		await addBoost(alex.client);
		await complete(sam.client, task);

		const { weekly } = await (await alex.client.api.history.$get()).json();
		expect(weekly.byMember.map((entry) => entry.points)).toEqual([10, 10]);
	});

	it('does not touch the old counter quests', async () => {
		const { alex, readPot } = await openHousehold();
		const quest = await (
			await alex.client.api.rewards.quests.$post({
				json: { title: '2 fois', icon: 'laundry', targetCount: 2, bonusPoints: 50 }
			})
		).json();
		await addBoost(alex.client);

		await alex.client.api.rewards.quests[':id'].advance.$post({ param: { id: quest.id }, json: { currentCount: 0 } });
		await alex.client.api.rewards.quests[':id'].advance.$post({ param: { id: quest.id }, json: { currentCount: 1 } });

		expect(await readPot()).toBe(50);
	});
});

describe('creating and stopping a bonus', () => {
	it('refuses a window that is over or longer than seven days', async () => {
		const { alex } = await openHousehold();

		const past = await alex.client.api.boosts.$post({ json: { ...rush, endsAt: Date.now() - 1 } });
		const far = await alex.client.api.boosts.$post({ json: { ...rush, endsAt: Date.now() + 8 * 24 * HOUR_MS } });

		expect([past.status, far.status]).toEqual([400, 400]);
		expect(await listBoosts(alex.client)).toEqual([]);
	});

	it('refuses an invalid multiplier, room and title', async () => {
		const { alex } = await openHousehold();
		const replies = await Promise.all([
			alex.client.api.boosts.$post({ json: { ...rush, multiplier: 1 } }),
			alex.client.api.boosts.$post({ json: { ...rush, multiplier: 6 } }),
			alex.client.api.boosts.$post({ json: { ...rush, room: 'Grenier' } }),
			alex.client.api.boosts.$post({ json: { ...rush, title: ' ' } })
		]);
		expect(replies.map((reply) => reply.status)).toEqual([400, 400, 400, 400]);
	});

	it('stops a bonus for the household', async () => {
		const { alex, sam } = await openHousehold();
		const id = await addBoost(alex.client);

		expect((await sam.client.api.boosts[':id'].$delete({ param: { id } })).status).toBe(200);

		expect(await listBoosts(alex.client)).toEqual([]);
		expect((await alex.client.api.boosts[':id'].$delete({ param: { id } })).status).toBe(404);
	});
});

describe('isolation between households', () => {
	it('keeps the bonuses of household A away from household B, in the lists and in the points', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		const id = await addBoost(a.alex.client);
		const bTask = await addTask(b.alex.client);

		expect(await listBoosts(b.alex.client)).toEqual([]);
		expect((await readDay(b.alex.client)).boosts).toEqual([]);
		expect((await b.alex.client.api.boosts[':id'].$delete({ param: { id } })).status).toBe(404);
		expect(await (await complete(b.alex.client, bTask)).json()).toMatchObject({ points: 10 });

		expect(await listBoosts(a.alex.client)).toMatchObject([{ id }]);
		expect([await a.readPot(), await b.readPot()]).toEqual([0, 10]);
	});

	it('answers nothing without a session', async () => {
		expect((await connect().api.boosts.$get()).status).toBe(401);
	});
});
