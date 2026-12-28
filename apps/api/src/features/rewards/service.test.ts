import { describe, expect, it } from 'vitest';
import { applyPoints } from '@homequest/domain';
import { connect, db, openHousehold, type Client } from '../../../test/household.ts';
import { addPoints } from '../../lib/db/pot.ts';

const pizza = { title: 'Soirée pizza', description: 'Celle du coin', icon: 'pizza', costPoints: 100 };
const laundry = { title: '3 lessives', icon: 'laundry', targetCount: 3, bonusPoints: 50 };

async function addReward(client: Client, changes: Partial<typeof pizza> = {}) {
	return (await (await client.api.rewards.$post({ json: { ...pizza, ...changes } })).json()).id;
}

async function addQuest(client: Client, changes: Partial<typeof laundry> = {}) {
	return (await (await client.api.rewards.quests.$post({ json: { ...laundry, ...changes } })).json()).id;
}

const redeem = (client: Client, id: string) => client.api.rewards[':id'].redeem.$post({ param: { id } });
const advance = (client: Client, id: string) => client.api.rewards.quests[':id'].advance.$post({ param: { id } });
const readRewards = async (client: Client) => (await client.api.rewards.$get()).json();
const readFeed = async (client: Client) => (await (await client.api.history.$get()).json()).days.flatMap((day) => day.events);

describe('unlocking a reward', () => {
	it('debits its exact cost and writes it in the journal', async () => {
		const { alex, readPot } = await openHousehold({ points: 100 });
		const id = await addReward(alex.client);

		const response = await redeem(alex.client, id);

		expect(await response.json()).toEqual({ redeemed: { title: 'Soirée pizza', icon: 'pizza', points: 100 } });
		expect(await readPot()).toBe(0);
		expect(await readFeed(alex.client)).toMatchObject([{ kind: 'reward', title: 'Soirée pizza', points: -100, memberName: 'Alex' }]);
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

	it('spends the same points only once when both partners tap', async () => {
		const { alex, sam, readPot } = await openHousehold({ points: 150 });
		const id = await addReward(alex.client);

		const statuses = (await Promise.all([redeem(alex.client, id), redeem(sam.client, id), redeem(alex.client, id)])).map((response) => response.status);

		expect(statuses.sort()).toEqual([200, 409, 409]);
		expect(await readPot()).toBe(50);
		expect(await readFeed(alex.client)).toHaveLength(1);
	});
});

describe('the pinned reward', () => {
	it('is unique in the household', async () => {
		const { alex } = await openHousehold();
		const first = await addReward(alex.client);
		const second = await addReward(alex.client, { title: 'Massage' });
		const pin = (id: string, pinned: boolean) => alex.client.api.rewards[':id'].pin.$put({ param: { id }, json: { pinned } });
		const pinned = async () => (await (await alex.client.api.rewards.pinned.$get()).json()).reward?.id;

		await pin(first, true);
		await pin(second, true);
		expect(await pinned()).toBe(second);
		expect((await readRewards(alex.client)).rewards.filter((reward) => reward.pinned)).toHaveLength(1);

		await pin(second, false);
		expect(await pinned()).toBeUndefined();
	});
});

describe('a quest', () => {
	it('pays its bonus once, at the last step', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addQuest(alex.client);

		expect(await (await advance(alex.client, id)).json()).toEqual({ completed: null });
		await advance(sam.client, id);
		expect(await readPot()).toBe(0);
		expect(await (await advance(alex.client, id)).json()).toEqual({ completed: { title: '3 lessives', icon: 'laundry', points: 50 } });
		expect((await advance(sam.client, id)).status).toBe(409);

		expect(await readPot()).toBe(50);
		expect((await readRewards(alex.client)).completedQuests).toMatchObject([{ id, currentCount: 3 }]);
	});

	it('pays once when both partners make the last step together', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addQuest(alex.client, { targetCount: 1 });

		await Promise.all([advance(alex.client, id), advance(sam.client, id)]);

		expect(await readPot()).toBe(50);
	});
});

it('applies points in SQL exactly like the domain rule', async () => {
	const household = await openHousehold({ points: 5 });
	let expected = 5;
	for (const delta of [10, -3, -40, 7]) {
		await addPoints(db, household.id, delta);
		expected = applyPoints(expected, delta);
		expect(await household.readPot()).toBe(expected);
	}
});

describe('isolation between households', () => {
	it('keeps household B away from the rewards and quests of household A', async () => {
		const a = await openHousehold({ points: 500 });
		const b = await openHousehold({ points: 500 });
		const rewardId = await addReward(a.alex.client);
		const questId = await addQuest(a.alex.client, { targetCount: 1 });
		const intruder = b.alex.client.api.rewards;

		const view = await readRewards(b.alex.client);
		expect([view.rewards, view.activeQuests]).toEqual([[], []]);

		const attempts = await Promise.all([
			intruder[':id'].$get({ param: { id: rewardId } }),
			intruder[':id'].$put({ param: { id: rewardId }, json: { ...pizza, costPoints: 1 } }),
			intruder[':id'].$delete({ param: { id: rewardId } }),
			intruder[':id'].pin.$put({ param: { id: rewardId }, json: { pinned: true } }),
			redeem(b.alex.client, rewardId),
			intruder.quests[':id'].$delete({ param: { id: questId } }),
			advance(b.alex.client, questId)
		]);
		expect(attempts.map((response) => response.status)).toEqual([404, 404, 404, 404, 404, 404, 409]);

		const untouched = await readRewards(a.alex.client);
		expect(untouched.rewards).toMatchObject([{ id: rewardId, costPoints: 100, pinned: false }]);
		expect(untouched.activeQuests).toMatchObject([{ id: questId, currentCount: 0 }]);
		expect([await a.readPot(), await b.readPot()]).toEqual([500, 500]);
	});

	it('answers nothing without a session', async () => {
		expect((await connect().api.rewards.$get()).status).toBe(401);
	});
});
