import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connect, dishes, openHousehold, type Client } from '../../../test/household.ts';

const TUESDAY_NOON = new Date('2026-03-10T11:00:00Z');
const COMPLETED_QUESTS_SHOWN = 10;

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: TUESDAY_NOON });
});

afterEach(() => {
	vi.useRealTimers();
});

const pizza = { title: 'Soirée pizza', description: 'Celle du coin', icon: 'pizza', costPoints: 100 };
const laundry = { title: '3 lessives', icon: 'laundry', targetCount: 3, bonusPoints: 50 };

async function addReward(client: Client, changes: Partial<typeof pizza> = {}) {
	const response = await client.api.rewards.$post({ json: { ...pizza, ...changes } });
	expect(response.status).toBe(201);
	return (await response.json()).id;
}

async function addQuest(client: Client, changes: Partial<typeof laundry> = {}) {
	const response = await client.api.rewards.quests.$post({ json: { ...laundry, ...changes } });
	expect(response.status).toBe(201);
	return (await response.json()).id;
}

const redeem = (client: Client, id: string, lastRedemptionId: string | null = null) =>
	client.api.rewards[':id'].redeem.$post({ param: { id }, json: { lastRedemptionId } });
const pin = (client: Client, id: string, pinned: boolean) =>
	client.api.rewards[':id'].pin.$put({ param: { id }, json: { pinned } });
const readPinned = async (client: Client) => (await (await client.api.rewards.pinned.$get()).json()).reward;
const readPotView = async (client: Client) => (await client.api.rewards.$get()).json();
const readFeed = async (client: Client) =>
	(await (await client.api.history.$get()).json()).days.flatMap((day) => day.events);

describe('the pot view', () => {
	it('answers the rewards, the quests and the week', async () => {
		const { alex } = await openHousehold();
		const rewardId = await addReward(alex.client);
		const activeQuestId = await addQuest(alex.client);
		const doneQuestId = await addQuest(alex.client, { title: 'Une lessive', targetCount: 1 });
		await alex.client.api.rewards.quests[':id'].advance.$post({
			param: { id: doneQuestId },
			json: { currentCount: 0 }
		});

		const view = await readPotView(alex.client);

		expect(Object.keys(view).sort()).toEqual(['activeQuests', 'completedQuests', 'rewards', 'week']);
		expect(view.rewards).toEqual([{ id: rewardId, ...pizza, pinned: false, lastRedemptionId: null }]);
		expect(view.activeQuests).toMatchObject([{ id: activeQuestId, currentCount: 0, status: 'active' }]);
		expect(view.completedQuests).toMatchObject([{ id: doneQuestId, currentCount: 1, status: 'completed' }]);
		expect(view.week).toEqual({ done: [false, false, false, false, false, false, false], today: 1 });
	});

	it('lights the days done this week', async () => {
		const { alex } = await openHousehold();
		const task = await (await alex.client.api.tasks.$post({ json: dishes })).json();
		await alex.client.api.tasks[':id'].complete.$post({ param: { id: task.id }, json: { lastCompletionId: null } });

		const view = await readPotView(alex.client);

		expect(view.week).toEqual({ done: [false, true, false, false, false, false, false], today: 1 });
	});

	it('shows the pinned reward first, then the cheapest', async () => {
		const { alex } = await openHousehold();
		const pizzaId = await addReward(alex.client);
		const cinemaId = await addReward(alex.client, { title: 'Soirée cinéma', costPoints: 60 });
		const massageId = await addReward(alex.client, { title: 'Massage', costPoints: 200 });
		await pin(alex.client, massageId, true);

		const view = await readPotView(alex.client);

		expect(view.rewards.map((reward) => reward.id)).toEqual([massageId, cinemaId, pizzaId]);
	});

	it('keeps only the ten most recent completed quests', async () => {
		const { alex } = await openHousehold();
		const ids: string[] = [];
		for (let index = 0; index < COMPLETED_QUESTS_SHOWN + 1; index += 1) {
			const id = await addQuest(alex.client, { title: `Quête ${index}`, targetCount: 1 });
			await alex.client.api.rewards.quests[':id'].advance.$post({ param: { id }, json: { currentCount: 0 } });
			ids.push(id);
			vi.setSystemTime(Date.now() + 1);
		}

		const view = await readPotView(alex.client);

		expect(view.completedQuests).toHaveLength(COMPLETED_QUESTS_SHOWN);
		expect(view.completedQuests[0]?.id).toBe(ids[COMPLETED_QUESTS_SHOWN]);
		expect(view.completedQuests.map((quest) => quest.id)).not.toContain(ids[0]);
		expect(view.activeQuests).toEqual([]);
	});
});

describe('creating a reward', () => {
	it('adds the reward to the pot view', async () => {
		const { alex } = await openHousehold();

		const id = await addReward(alex.client);

		expect((await readPotView(alex.client)).rewards).toEqual([{ id, ...pizza, pinned: false, lastRedemptionId: null }]);
	});

	it('refuses a free reward', async () => {
		const { alex } = await openHousehold();

		const response = await alex.client.api.rewards.$post({ json: { ...pizza, costPoints: 0 } });

		expect(response.status).toBe(400);
		expect((await readPotView(alex.client)).rewards).toEqual([]);
	});
});

describe('unlocking a reward', () => {
	it('debits its exact cost and writes it in the journal', async () => {
		const { alex, readPot } = await openHousehold({ points: 100 });
		const id = await addReward(alex.client);

		const response = await redeem(alex.client, id);

		expect(await response.json()).toEqual({ title: 'Soirée pizza', icon: 'pizza', points: 100, debited: true });
		expect(await readPot()).toBe(0);
		expect(await readFeed(alex.client)).toMatchObject([
			{ kind: 'reward', title: 'Soirée pizza', points: -100, memberName: 'Alex' }
		]);
	});

	it('is refused when one point is missing', async () => {
		const { alex, readPot } = await openHousehold({ points: 99 });
		const id = await addReward(alex.client);

		const response = await redeem(alex.client, id);

		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({ error: 'Pas encore assez de points dans la cagnotte.' });
		expect(await readPot()).toBe(99);
		expect(await readFeed(alex.client)).toEqual([]);
	});

	it('spends the points once when the same request is sent twice', async () => {
		const { alex, readPot } = await openHousehold({ points: 250 });
		const id = await addReward(alex.client);

		const first = await (await redeem(alex.client, id)).json();
		const second = await (await redeem(alex.client, id)).json();

		expect(second).toEqual({ ...first, debited: false });
		expect(await readPot()).toBe(150);
	});

	it('answers a retry even when the first request emptied the pot', async () => {
		const { alex, readPot } = await openHousehold({ points: 100 });
		const id = await addReward(alex.client);
		await redeem(alex.client, id);

		const retry = await redeem(alex.client, id);

		expect([retry.status, await retry.json()]).toMatchObject([200, { debited: false }]);
		expect(await readPot()).toBe(0);
	});

	it('spends the points once when both partners tap at the same moment', async () => {
		const { alex, sam, readPot } = await openHousehold({ points: 500 });
		const id = await addReward(alex.client);

		const replies = await Promise.all([alex, sam, alex].map(async ({ client }) => (await redeem(client, id)).json()));

		expect(replies.filter((reply) => reply.debited)).toHaveLength(1);
		expect(await readPot()).toBe(400);
		expect(await readFeed(alex.client)).toHaveLength(1);
	});

	it('never overdraws the pot with two rewards at the same moment', async () => {
		const { alex, sam, readPot } = await openHousehold({ points: 150 });
		const [first, second] = [await addReward(alex.client), await addReward(alex.client)];

		const statuses = (await Promise.all([redeem(alex.client, first), redeem(sam.client, second)])).map(
			(response) => response.status
		);

		expect(statuses.sort()).toEqual([200, 409]);
		expect(await readPot()).toBe(50);
	});

	it('can be unlocked again once the first time is seen', async () => {
		const { alex, readPot } = await openHousehold({ points: 200 });
		const id = await addReward(alex.client);
		await redeem(alex.client, id);

		const [seen] = (await readPotView(alex.client)).rewards;
		expect(seen?.lastRedemptionId).toBeTypeOf('string');
		expect(await (await redeem(alex.client, id, seen?.lastRedemptionId ?? null)).json()).toMatchObject({
			debited: true
		});
		expect(await readPot()).toBe(0);
	});

	it('spends once when a retry lands at the same millisecond as a newer unlock', async () => {
		const { alex, readPot } = await openHousehold({ points: 200 });
		const id = await addReward(alex.client);
		await redeem(alex.client, id);
		const [seen] = (await readPotView(alex.client)).rewards;
		const seenId = seen?.lastRedemptionId ?? null;

		const second = await (await redeem(alex.client, id, seenId)).json();
		const [latest] = (await readPotView(alex.client)).rewards;
		const stale = await (await redeem(alex.client, id, seenId)).json();

		expect(second.debited).toBe(true);
		expect(latest?.lastRedemptionId).not.toBe(seenId);
		expect(stale).toEqual({ ...second, debited: false });
		expect(await readPot()).toBe(0);
		expect(await readFeed(alex.client)).toHaveLength(2);
	});
});

describe('the pinned reward', () => {
	it('is unique in the household', async () => {
		const { alex } = await openHousehold();
		const first = await addReward(alex.client);
		const second = await addReward(alex.client, { title: 'Massage' });

		await pin(alex.client, first, true);
		await pin(alex.client, second, true);
		expect(await readPinned(alex.client)).toMatchObject({ id: second });
		expect((await readPotView(alex.client)).rewards.filter((reward) => reward.pinned)).toHaveLength(1);

		await pin(alex.client, second, false);
		expect(await readPinned(alex.client)).toBeNull();
	});
});

describe('editing and deleting a reward', () => {
	it('saves the new title and cost', async () => {
		const { alex } = await openHousehold();
		const id = await addReward(alex.client);

		const response = await alex.client.api.rewards[':id'].$put({
			param: { id },
			json: { ...pizza, title: 'Soirée cinéma', costPoints: 60 }
		});

		expect(response.status).toBe(200);
		expect((await readPotView(alex.client)).rewards).toMatchObject([{ id, title: 'Soirée cinéma', costPoints: 60 }]);
	});

	it('reads the reward back to prefill the edit form', async () => {
		const { alex } = await openHousehold();
		const id = await addReward(alex.client);

		const response = await alex.client.api.rewards[':id'].$get({ param: { id } });

		expect((await response.json()).reward).toEqual({ id, ...pizza, pinned: false });
	});

	it('hides a deleted reward from the lists, the pin and the reads', async () => {
		const { alex } = await openHousehold();
		const id = await addReward(alex.client);
		await pin(alex.client, id, true);

		expect((await alex.client.api.rewards[':id'].$delete({ param: { id } })).status).toBe(200);

		expect((await readPotView(alex.client)).rewards).toEqual([]);
		expect(await readPinned(alex.client)).toBeNull();
		expect((await alex.client.api.rewards[':id'].$get({ param: { id } })).status).toBe(404);
		expect((await alex.client.api.rewards[':id'].$delete({ param: { id } })).status).toBe(404);
		expect((await pin(alex.client, id, true)).status).toBe(404);
		expect(
			(await alex.client.api.rewards[':id'].$put({ param: { id }, json: { ...pizza, title: 'Zombie' } })).status
		).toBe(404);
	});

	it('refuses to unlock a deleted reward and keeps the journal of past unlocks', async () => {
		const { alex, readPot } = await openHousehold({ points: 300 });
		const id = await addReward(alex.client);
		await redeem(alex.client, id);
		await alex.client.api.rewards[':id'].$delete({ param: { id } });

		expect((await redeem(alex.client, id)).status).toBe(404);

		expect(await readPot()).toBe(200);
		expect(await readFeed(alex.client)).toMatchObject([{ kind: 'reward', title: 'Soirée pizza', points: -100 }]);
	});

	it('spends nothing when the deletion lands at the same moment as the unlock', async () => {
		const { alex, readPot } = await openHousehold({ points: 100 });
		const id = await addReward(alex.client);

		const [, unlocked] = await Promise.all([
			alex.client.api.rewards[':id'].$delete({ param: { id } }),
			redeem(alex.client, id)
		]);

		const feed = await readFeed(alex.client);
		expect(feed).toHaveLength(unlocked.status === 200 ? 1 : 0);
		expect(await readPot()).toBe(unlocked.status === 200 ? 0 : 100);
	});
});

describe('isolation between households', () => {
	it('keeps household B away from the rewards of household A', async () => {
		const a = await openHousehold({ points: 500 });
		const b = await openHousehold({ points: 500 });
		const rewardId = await addReward(a.alex.client);
		const intruder = b.alex.client.api.rewards;

		const attempts = await Promise.all([
			intruder[':id'].$get({ param: { id: rewardId } }),
			intruder[':id'].$put({ param: { id: rewardId }, json: { ...pizza, costPoints: 1 } }),
			intruder[':id'].$delete({ param: { id: rewardId } }),
			intruder[':id'].pin.$put({ param: { id: rewardId }, json: { pinned: true } }),
			redeem(b.alex.client, rewardId)
		]);

		expect(attempts.map((response) => response.status)).toEqual([404, 404, 404, 404, 404]);
		expect((await readPotView(a.alex.client)).rewards).toMatchObject([
			{ id: rewardId, costPoints: 100, pinned: false }
		]);
		expect([await a.readPot(), await b.readPot()]).toEqual([500, 500]);
	});

	it('does not leak a new reward of household B into household A', async () => {
		const a = await openHousehold();
		const b = await openHousehold();

		await addReward(b.alex.client);

		expect((await readPotView(a.alex.client)).rewards).toEqual([]);
		expect((await readPotView(b.alex.client)).rewards).toHaveLength(1);
	});

	it('does not show the quests of household A to household B', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		await addQuest(a.alex.client);
		const doneQuestId = await addQuest(a.alex.client, { title: 'Une lessive', targetCount: 1 });
		await a.alex.client.api.rewards.quests[':id'].advance.$post({
			param: { id: doneQuestId },
			json: { currentCount: 0 }
		});

		const view = await readPotView(b.alex.client);

		expect([view.activeQuests, view.completedQuests]).toEqual([[], []]);
	});

	it('never shows the pinned reward of household A to household B', async () => {
		const [a, b] = [await openHousehold(), await openHousehold()];
		await pin(a.alex.client, await addReward(a.alex.client), true);

		expect(await readPinned(b.alex.client)).toBeNull();
	});

	it('keeps the pinned reward of household A whatever household B pins', async () => {
		const [a, b] = [await openHousehold(), await openHousehold()];
		const pinnedByA = await addReward(a.alex.client);
		await pin(a.alex.client, pinnedByA, true);

		expect((await pin(b.alex.client, pinnedByA, false)).status).toBe(404);
		await pin(b.alex.client, await addReward(b.alex.client), true);

		expect(await readPinned(a.alex.client)).toMatchObject({ id: pinnedByA, pinned: true });
	});

	it('answers nothing without a session', async () => {
		const anonymous = connect();

		const attempts = await Promise.all([
			anonymous.api.rewards.$get(),
			anonymous.api.rewards.pinned.$get(),
			anonymous.api.rewards.$post({ json: pizza }),
			anonymous.api.rewards[':id'].$get({ param: { id: crypto.randomUUID() } }),
			anonymous.api.rewards[':id'].redeem.$post({
				param: { id: crypto.randomUUID() },
				json: { lastRedemptionId: null }
			})
		]);

		expect(attempts.map((response) => response.status)).toEqual([401, 401, 401, 401, 401]);
	});
});
