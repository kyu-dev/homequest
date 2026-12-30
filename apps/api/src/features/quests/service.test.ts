import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connect, openHousehold, type Client } from '../../../test/household.ts';

const TUESDAY_NOON = new Date('2026-03-10T11:00:00Z');

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: TUESDAY_NOON });
});

afterEach(() => {
	vi.useRealTimers();
});

const laundry = { title: '3 lessives', icon: 'laundry', targetCount: 3, bonusPoints: 50 };

async function addQuest(client: Client, changes: Partial<typeof laundry> = {}) {
	const response = await client.api.rewards.quests.$post({ json: { ...laundry, ...changes } });
	expect(response.status).toBe(201);
	return (await response.json()).id;
}

const advance = (client: Client, id: string, currentCount = 0) =>
	client.api.rewards.quests[':id'].advance.$post({ param: { id }, json: { currentCount } });
const remove = (client: Client, id: string) => client.api.rewards.quests[':id'].$delete({ param: { id } });
const readPotView = async (client: Client) => (await client.api.rewards.$get()).json();

describe('creating a quest', () => {
	it('adds an active quest to the pot view', async () => {
		const { alex } = await openHousehold();

		const id = await addQuest(alex.client);

		const view = await readPotView(alex.client);
		expect(view.activeQuests).toMatchObject([
			{ id, title: '3 lessives', icon: 'laundry', targetCount: 3, currentCount: 0, bonusPoints: 50, status: 'active' }
		]);
		expect(view.completedQuests).toEqual([]);
	});

	it('refuses a goal of zero', async () => {
		const { alex } = await openHousehold();

		const response = await alex.client.api.rewards.quests.$post({ json: { ...laundry, targetCount: 0 } });

		expect(response.status).toBe(400);
		expect((await readPotView(alex.client)).activeQuests).toEqual([]);
	});
});

describe('advancing a quest', () => {
	it('moves one step and shows the progress', async () => {
		const { alex } = await openHousehold();
		const id = await addQuest(alex.client);

		const response = await advance(alex.client, id, 0);

		expect(await response.json()).toEqual({ advanced: true, completed: null });
		expect((await readPotView(alex.client)).activeQuests).toMatchObject([{ id, currentCount: 1 }]);
	});

	it('pays the bonus when the last step is reached', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addQuest(alex.client);

		await advance(alex.client, id, 0);
		await advance(sam.client, id, 1);
		const response = await advance(alex.client, id, 2);

		expect(await response.json()).toEqual({
			advanced: true,
			completed: { title: '3 lessives', icon: 'laundry', points: 50 }
		});
		expect(await readPot()).toBe(50);
		const view = await readPotView(alex.client);
		expect(view.activeQuests).toEqual([]);
		expect(view.completedQuests).toMatchObject([{ id, currentCount: 3, status: 'completed' }]);
	});

	it('refuses a step once the goal is reached', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addQuest(alex.client, { targetCount: 1 });
		await advance(alex.client, id, 0);

		const response = await advance(alex.client, id, 1);

		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({ error: 'Cette quête est déjà terminée.' });
		expect(await readPot()).toBe(50);
	});

	it('moves one step when the same request is sent twice', async () => {
		const { alex } = await openHousehold();
		const id = await addQuest(alex.client);

		await advance(alex.client, id);
		const response = await advance(alex.client, id);

		expect(await response.json()).toEqual({ advanced: false, completed: null });
		expect((await readPotView(alex.client)).activeQuests).toMatchObject([{ id, currentCount: 1 }]);
	});

	it('does nothing when a completed quest is advanced with a stale count', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addQuest(alex.client, { targetCount: 1 });
		await advance(alex.client, id, 0);

		const response = await advance(alex.client, id, 0);

		expect(await response.json()).toEqual({ advanced: false, completed: null });
		expect(await readPot()).toBe(50);
		expect((await readPotView(alex.client)).completedQuests).toMatchObject([{ id, currentCount: 1 }]);
	});

	it('pays once when both partners make the last step together', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addQuest(alex.client, { targetCount: 1 });

		const replies = await Promise.all([alex, sam].map(async ({ client }) => (await advance(client, id)).json()));

		expect(replies.filter((reply) => reply.completed)).toHaveLength(1);
		expect(await readPot()).toBe(50);
	});

	it('answers 404 for an unknown quest', async () => {
		const { alex } = await openHousehold();

		const response = await advance(alex.client, crypto.randomUUID());

		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({ error: 'Quête introuvable.' });
	});
});

describe('deleting a quest', () => {
	it('removes an active quest from the pot view', async () => {
		const { alex } = await openHousehold();
		const id = await addQuest(alex.client);

		const response = await remove(alex.client, id);

		expect(await response.json()).toEqual({ deleted: true });
		expect((await readPotView(alex.client)).activeQuests).toEqual([]);
	});

	it('removes a completed quest and keeps its bonus in the pot', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addQuest(alex.client, { targetCount: 1 });
		await advance(alex.client, id, 0);

		const response = await remove(alex.client, id);

		expect(response.status).toBe(200);
		expect((await readPotView(alex.client)).completedQuests).toEqual([]);
		expect(await readPot()).toBe(50);
	});

	it('answers 404 when deleted twice', async () => {
		const { alex } = await openHousehold();
		const id = await addQuest(alex.client);
		await remove(alex.client, id);

		const response = await remove(alex.client, id);

		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({ error: 'Quête introuvable.' });
	});

	it('answers 404 for an unknown quest', async () => {
		const { alex } = await openHousehold();

		const response = await remove(alex.client, crypto.randomUUID());

		expect(response.status).toBe(404);
	});
});

describe('the quest URLs', () => {
	it('keeps a quest out of the reward routes', async () => {
		const { alex } = await openHousehold();
		const id = await addQuest(alex.client);

		const read = await alex.client.api.rewards[':id'].$get({ param: { id } });
		const deleted = await alex.client.api.rewards[':id'].$delete({ param: { id } });
		const advanced = await advance(alex.client, id, 0);

		expect([read.status, deleted.status, advanced.status]).toEqual([404, 404, 200]);
	});
});

describe('isolation between households', () => {
	it('keeps household B away from the quests of household A', async () => {
		const a = await openHousehold({ points: 100 });
		const b = await openHousehold({ points: 100 });
		const questId = await addQuest(a.alex.client);

		const attempts = await Promise.all([advance(b.alex.client, questId), remove(b.alex.client, questId)]);

		expect(attempts.map((response) => response.status)).toEqual([404, 404]);
		expect((await readPotView(a.alex.client)).activeQuests).toMatchObject([{ id: questId, currentCount: 0 }]);
		expect([await a.readPot(), await b.readPot()]).toEqual([100, 100]);
	});

	it('does not leak a new quest of household B into household A', async () => {
		const a = await openHousehold();
		const b = await openHousehold();

		await addQuest(b.alex.client);

		expect((await readPotView(a.alex.client)).activeQuests).toEqual([]);
		expect((await readPotView(b.alex.client)).activeQuests).toHaveLength(1);
	});

	it('answers nothing without a session', async () => {
		const anonymous = connect();

		const attempts = await Promise.all([
			anonymous.api.rewards.quests.$post({ json: laundry }),
			anonymous.api.rewards.quests[':id'].advance.$post({
				param: { id: crypto.randomUUID() },
				json: { currentCount: 0 }
			}),
			anonymous.api.rewards.quests[':id'].$delete({ param: { id: crypto.randomUUID() } })
		]);

		expect(attempts.map((response) => response.status)).toEqual([401, 401, 401]);
	});
});
