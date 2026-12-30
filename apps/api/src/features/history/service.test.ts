import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { connect, dishes, openHousehold, type Client } from '../../../test/household.ts';

const SUNDAY_NIGHT = new Date('2026-03-08T21:00:00Z');
const DAY_MS = 24 * 60 * 60 * 1000;

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: SUNDAY_NIGHT });
});

afterEach(() => {
	vi.useRealTimers();
});

const readHistory = async (client: Client) => (await client.api.history.$get()).json();

async function completeNewTask(client: Client, title: string) {
	const { id } = await (await client.api.tasks.$post({ json: { ...dishes, title } })).json();
	await client.api.tasks[':id'].complete.$post({ param: { id }, json: { lastCompletionId: null } });
	return id;
}

it('groups the journal by local day, latest first, and restarts the recap on Monday', async () => {
	const { alex, sam } = await openHousehold();
	await completeNewTask(alex.client, 'Dimanche');
	vi.setSystemTime(Date.now() + 2.5 * 60 * 60 * 1000);
	await completeNewTask(sam.client, 'Lundi');

	const { days, weekly } = await readHistory(alex.client);

	expect(days.map((day) => [day.day, day.events.map((event) => event.title)])).toEqual([
		['2026-03-09', ['Lundi']],
		['2026-03-08', ['Dimanche']]
	]);
	expect(weekly).toEqual({
		byMember: [{ memberId: sam.id, tasksDone: 1, points: 10 }],
		tasksDone: 1,
		pointsEarned: 10
	});
});

it('adds quest bonuses to the week and rewards to the journal', async () => {
	const { alex } = await openHousehold({ points: 40 });
	vi.setSystemTime(Date.now() + DAY_MS);
	const quest = await (
		await alex.client.api.rewards.quests.$post({ json: { title: 'Défi', icon: '', targetCount: 1, bonusPoints: 30 } })
	).json();
	await alex.client.api.rewards.quests[':id'].advance.$post({ param: { id: quest.id }, json: { currentCount: 0 } });
	vi.setSystemTime(Date.now() + 1000);
	const reward = await (
		await alex.client.api.rewards.$post({ json: { title: 'Café', icon: 'coffee', costPoints: 60 } })
	).json();
	await alex.client.api.rewards[':id'].redeem.$post({ param: { id: reward.id }, json: { lastRedemptionId: null } });

	const { days, weekly } = await readHistory(alex.client);

	expect(days[0]?.events).toMatchObject([
		{ kind: 'reward', points: -60, memberName: 'Alex' },
		{ kind: 'quest', points: 30, memberName: null }
	]);
	expect(weekly.pointsEarned).toBe(30);
});

it('keeps the completions of a removed member, without a name', async () => {
	const { alex, sam } = await openHousehold();
	await completeNewTask(sam.client, 'Vaisselle');
	await alex.client.api.household.members[':id'].$delete({ param: { id: sam.id } });

	expect((await readHistory(alex.client)).days[0]?.events).toMatchObject([
		{ title: 'Vaisselle', memberName: null, points: 10 }
	]);
});

it('never shows the journal of another household', async () => {
	const a = await openHousehold();
	const b = await openHousehold();
	await completeNewTask(a.alex.client, 'Secret');

	expect(await readHistory(b.alex.client)).toEqual({
		days: [],
		weekly: { byMember: [], tasksDone: 0, pointsEarned: 0 }
	});
	expect((await connect().api.history.$get()).status).toBe(401);
});

it('counts, per member, the tasks done and the points earned this week, from the completions', async () => {
	const { alex, sam } = await openHousehold();
	const post = async (client: Client, title: string, points: number) => {
		const { id } = await (await client.api.tasks.$post({ json: { ...dishes, title, points } })).json();
		await client.api.tasks[':id'].complete.$post({ param: { id }, json: { lastCompletionId: null } });
	};
	await post(alex.client, 'Petite', 5);
	await post(sam.client, 'Grosse', 30);
	await post(sam.client, 'Moyenne', 10);

	const { weekly } = await readHistory(alex.client);

	expect(weekly.byMember).toEqual(
		expect.arrayContaining([
			{ memberId: alex.id, tasksDone: 1, points: 5 },
			{ memberId: sam.id, tasksDone: 2, points: 40 }
		])
	);
	expect(weekly.pointsEarned).toBe(45);
});

it('names both members of a shared task and splits its points, the odd one to whoever ticked', async () => {
	const { alex, sam } = await openHousehold();
	const { id } = await (
		await alex.client.api.tasks.$post({ json: { ...dishes, title: 'Vaisselle', points: 5, shared: true } })
	).json();
	await alex.client.api.tasks[':id'].complete.$post({ param: { id }, json: { lastCompletionId: null } });

	const { days, weekly } = await readHistory(alex.client);

	expect(days[0]?.events).toMatchObject([{ memberName: 'Alex', participantNames: ['Alex', 'Sam'], points: 5 }]);
	expect(weekly.byMember).toEqual([
		{ memberId: alex.id, tasksDone: 1, points: 3 },
		{ memberId: sam.id, tasksDone: 1, points: 2 }
	]);
	expect(weekly.pointsEarned).toBe(5);
});
