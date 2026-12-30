import { describe, expect, it } from 'vitest';
import { connect, openHousehold, type Client } from '../../../test/household.ts';

const laundry = { title: '3 lessives', icon: 'laundry', targetCount: 3, bonusPoints: 50 };

async function addQuest(client: Client, changes: Partial<typeof laundry> = {}) {
	return (await (await client.api.rewards.quests.$post({ json: { ...laundry, ...changes } })).json()).id;
}

const advance = (client: Client, id: string, currentCount = 0) =>
	client.api.rewards.quests[':id'].advance.$post({ param: { id }, json: { currentCount } });
const readRewards = async (client: Client) => (await client.api.rewards.$get()).json();

describe('a quest', () => {
	it('pays its bonus once, at the last step', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addQuest(alex.client);

		expect(await (await advance(alex.client, id, 0)).json()).toEqual({ advanced: true, completed: null });
		await advance(sam.client, id, 1);
		expect(await readPot()).toBe(0);
		expect(await (await advance(alex.client, id, 2)).json()).toEqual({
			advanced: true,
			completed: { title: '3 lessives', icon: 'laundry', points: 50 }
		});
		expect((await advance(sam.client, id, 3)).status).toBe(409);

		expect(await readPot()).toBe(50);
		expect((await readRewards(alex.client)).completedQuests).toMatchObject([{ id, currentCount: 3 }]);
	});

	it('moves one step when the same request is sent twice', async () => {
		const { alex } = await openHousehold();
		const id = await addQuest(alex.client);

		await advance(alex.client, id);
		expect(await (await advance(alex.client, id)).json()).toEqual({ advanced: false, completed: null });

		expect((await readRewards(alex.client)).activeQuests).toMatchObject([{ id, currentCount: 1 }]);
	});

	it('pays once when both partners make the last step together', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addQuest(alex.client, { targetCount: 1 });

		const replies = await Promise.all([alex, sam].map(async ({ client }) => (await advance(client, id)).json()));

		expect(replies.filter((reply) => reply.completed)).toHaveLength(1);
		expect(await readPot()).toBe(50);
	});
});

describe('isolation between households', () => {
	it('keeps household B away from the quests of household A', async () => {
		const a = await openHousehold({ points: 500 });
		const b = await openHousehold({ points: 500 });
		const questId = await addQuest(a.alex.client, { targetCount: 1 });

		const attempts = await Promise.all([
			b.alex.client.api.rewards.quests[':id'].$delete({ param: { id: questId } }),
			advance(b.alex.client, questId)
		]);
		expect(attempts.map((response) => response.status)).toEqual([404, 404]);

		expect((await readRewards(a.alex.client)).activeQuests).toMatchObject([{ id: questId, currentCount: 0 }]);
		expect([await a.readPot(), await b.readPot()]).toEqual([500, 500]);
	});

	it('answers nothing without a session', async () => {
		expect((await connect().api.rewards.quests.$post({ json: laundry })).status).toBe(401);
	});
});
