import { describe, expect, it } from 'vitest';
import { openHousehold, type Client } from '../../../test/household.ts';
import { readQuest, startQuest } from '../../../test/quests.ts';
import {
	addReward,
	addTask,
	complete,
	freezeClock,
	HOUR_MS,
	readDay,
	redeem,
	setActive,
	undo,
	wait
} from '../../../test/tasks.ts';

freezeClock();

const BONUS = 15;
const readFeed = async (client: Client) =>
	(await (await client.api.history.$get()).json()).days.flatMap((day) => day.events);

async function openQuest(changes: Parameters<typeof startQuest>[1] = {}, points = 0) {
	const household = await openHousehold({ points });
	const { client } = household.alex;
	const dishes = await addTask(client, { title: 'Vaisselle', room: 'Cuisine' });
	const vacuum = await addTask(client, { title: 'Aspirateur', room: 'Salon' });
	const oven = await addTask(client, { title: 'Four', room: 'Cuisine', startOn: '2026-03-08' });
	await startQuest(household.id, changes);
	return { ...household, client, dishes, vacuum, oven };
}

describe('the progress of a quest', () => {
	it('follows the tasks, credits the bonus with the last one and enters the journal', async () => {
		const { client, dishes, vacuum, readPot } = await openQuest();

		expect(await (await complete(client, dishes)).json()).toMatchObject({ credited: true, wonQuest: null });
		expect(await readQuest(client)).toMatchObject({ doneCount: 1, won: false });
		expect(await readPot()).toBe(10);

		expect(await (await complete(client, vacuum)).json()).toMatchObject({
			wonQuest: { title: 'Coup de feu', icon: 'trophy', points: BONUS }
		});
		expect(await readQuest(client)).toMatchObject({ doneCount: 2, won: true });
		expect(await readPot()).toBe(20 + BONUS);
		expect((await readFeed(client)).find(({ kind }) => kind === 'quest')).toMatchObject({
			title: 'Coup de feu',
			points: BONUS
		});
	});

	it('ignores a task planned later or created after the start', async () => {
		const { client } = await openQuest();
		const later = await addTask(client, { title: 'Plus tard', startOn: '2026-03-12' });
		wait(1000);
		const added = await addTask(client, { title: 'Ajoutée' });

		for (const id of [later, added]) await complete(client, id);

		expect(await readQuest(client)).toMatchObject({ doneCount: 0 });
	});

	it('counts the same task once, even ticked again', async () => {
		const { client } = await openHousehold().then(async ({ id, alex }) => {
			await addTask(alex.client, { title: 'Une fois', recurrence: { type: 'once' } });
			await startQuest(id);
			return alex;
		});
		const [task] = (await readDay(client)).dueToday;
		const { completionId } = await (await complete(client, task!.id)).json();
		await setActive(client, task!.id, true);

		await complete(client, task!.id, completionId);

		expect(await readQuest(client)).toMatchObject({ doneCount: 1, won: false });
	});

	it('only follows its room', async () => {
		const { client, vacuum, dishes } = await openQuest({ kind: 'room', room: 'Cuisine' });

		await complete(client, vacuum);
		expect(await readQuest(client)).toMatchObject({ doneCount: 0 });

		await complete(client, dishes);
		expect(await readQuest(client)).toMatchObject({ doneCount: 1 });
	});

	it('only follows late tasks when it is about catching up', async () => {
		const { client, dishes, oven } = await openQuest({ kind: 'late', targetCount: 1 });

		expect((await (await complete(client, dishes)).json()).wonQuest).toBeNull();
		expect((await (await complete(client, oven)).json()).wonQuest).not.toBeNull();
	});

	it('needs a task from each member when it is for everyone', async () => {
		const { alex, sam, dishes, vacuum, oven } = await openQuest({ kind: 'everyone' });

		await complete(alex.client, dishes);
		await complete(alex.client, vacuum);
		expect(await readQuest(alex.client)).toMatchObject({ doneCount: 1, won: false });

		await complete(sam.client, oven);
		expect(await readQuest(alex.client)).toMatchObject({ doneCount: 2, won: true });
	});

	it('marks the tasks that count, until it is won', async () => {
		const { client, dishes, oven } = await openQuest({ kind: 'room', room: 'Cuisine' });
		const marked = async () => {
			const { overdue, dueToday } = await readDay(client);
			return [...overdue, ...dueToday].filter(({ inQuest }) => inQuest).map(({ title }) => title);
		};
		expect(await marked()).toEqual(['Four', 'Vaisselle']);

		await complete(client, dishes);
		expect(await marked()).toEqual(['Four']);

		await complete(client, oven);
		expect(await marked()).toEqual([]);
	});

	it('is lost without a penalty when the time is up', async () => {
		const { client, dishes, vacuum, readPot } = await openQuest();
		await complete(client, dishes);
		wait(2 * HOUR_MS);

		expect(await readQuest(client)).toBeNull();
		expect((await (await complete(client, vacuum)).json()).wonQuest).toBeNull();
		expect(await readPot()).toBe(20);
	});
});

describe('two members at the same moment', () => {
	it('credits the bonus once when each ticks one of the last tasks', async () => {
		const { alex, sam, dishes, vacuum, oven, readPot } = await openQuest();
		await complete(alex.client, oven);

		const responses = await Promise.all([complete(alex.client, dishes), complete(sam.client, vacuum)]);

		const bodies = await Promise.all(responses.map((response) => response.json()));
		expect(bodies.filter(({ wonQuest }) => wonQuest)).toHaveLength(1);
		expect(await readPot()).toBe(30 + BONUS);
	});

	it('credits the bonus once when both tick the same last task', async () => {
		const { alex, sam, dishes, vacuum, readPot } = await openQuest();
		await complete(alex.client, dishes);

		await Promise.all([complete(alex.client, vacuum), complete(sam.client, vacuum)]);

		expect(await readPot()).toBe(20 + BONUS);
	});

	it('takes the bonus back once when both undo the same task', async () => {
		const { alex, sam, dishes, vacuum, readPot } = await openQuest({}, 100);
		await complete(alex.client, dishes);
		const { completionId } = await (await complete(alex.client, vacuum)).json();

		await Promise.all([undo(alex.client, completionId), undo(sam.client, completionId)]);

		expect(await readPot()).toBe(110);
	});
});

describe('undoing a task of a quest', () => {
	it('only removes the points of the task when the quest was not won yet', async () => {
		const { client, dishes, readPot } = await openQuest({}, 100);
		const { completionId } = await (await complete(client, dishes)).json();

		await undo(client, completionId);

		expect(await readPot()).toBe(100);
		expect(await readQuest(client)).toMatchObject({ doneCount: 0, won: false });
	});

	it('takes the bonus back, reopens the quest and lets it be won again once', async () => {
		const { client, dishes, vacuum, readPot } = await openQuest();
		await complete(client, dishes);
		const { completionId } = await (await complete(client, vacuum)).json();

		expect((await undo(client, completionId)).status).toBe(200);
		expect(await readPot()).toBe(10);
		expect(await readQuest(client)).toMatchObject({ doneCount: 1, won: false });
		expect((await readFeed(client)).map(({ kind }) => kind)).toEqual(['task']);

		expect((await (await complete(client, vacuum)).json()).wonQuest).toMatchObject({ points: BONUS });
		expect(await readPot()).toBe(20 + BONUS);
	});

	it('keeps the bonus when enough other tasks were done in time', async () => {
		const { client, dishes, vacuum, oven, readPot } = await openQuest();
		const { completionId } = await (await complete(client, dishes)).json();
		await complete(client, vacuum);
		await complete(client, oven);

		await undo(client, completionId);

		expect(await readPot()).toBe(20 + BONUS);
		expect(await readQuest(client)).toMatchObject({ won: true });
	});

	it('takes the bonus back even after the end, without giving the quest another chance', async () => {
		const { client, dishes, vacuum, readPot } = await openQuest();
		await complete(client, dishes);
		const { completionId } = await (await complete(client, vacuum)).json();
		wait(3 * HOUR_MS);

		await undo(client, completionId);
		await complete(client, vacuum);

		expect(await readPot()).toBe(20);
	});

	it('is refused when the bonus is already spent', async () => {
		const { client, dishes, vacuum, readPot } = await openQuest();
		await complete(client, dishes);
		const { completionId } = await (await complete(client, vacuum)).json();
		await redeem(client, await addReward(client, 15));

		const response = await undo(client, completionId);

		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({ error: 'Ces points sont déjà dépensés.' });
		expect(await readPot()).toBe(20);
		expect(await readQuest(client)).toMatchObject({ won: true });
	});
});

describe('two households', () => {
	it('never share a quest nor its progress', async () => {
		const a = await openQuest();
		const b = await openHousehold();
		for (const title of ['Une', 'Deux']) await complete(b.alex.client, await addTask(b.alex.client, { title }));

		expect(await readQuest(b.alex.client)).toBeNull();
		expect(await b.readPot()).toBe(20);
		expect(await readQuest(a.client)).toMatchObject({ doneCount: 0, won: false });
	});
});
