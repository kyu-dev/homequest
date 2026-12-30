import { describe, expect, it } from 'vitest';
import { db, openHousehold, type Client } from '../../../test/household.ts';
import { addTask, complete, freezeClock, HOUR_MS, readDay, wait } from '../../../test/tasks.ts';
import { members } from '../../lib/db/schema.ts';

freezeClock();

describe('the day plan', () => {
	it('splits tasks into overdue, due today and soon, and hides the distant ones', async () => {
		const { alex } = await openHousehold();
		const overdue = await addTask(alex.client, { title: 'En retard', startOn: '2026-03-08' });
		const today = await addTask(alex.client, { title: 'Aujourd’hui', startOn: '2026-03-10' });
		const soon = await addTask(alex.client, { title: 'Bientôt', startOn: '2026-03-12' });
		await addTask(alex.client, { title: 'Lointain', startOn: '2026-03-20' });

		const day = await readDay(alex.client);

		expect(day.overdue.map((task) => task.id)).toEqual([overdue]);
		expect(day.dueToday.map((task) => task.id)).toEqual([today]);
		expect(day.soon.map((task) => task.id)).toEqual([soon]);
	});

	it('marks a one-off task as not recurring and a rhythmic one as recurring', async () => {
		const { alex } = await openHousehold();
		await addTask(alex.client);
		await addTask(alex.client, { title: 'Une fois', recurrence: { type: 'once' } });

		const day = await readDay(alex.client);

		expect(day.dueToday.map(({ title, recurring }) => [title, recurring])).toEqual([
			['Une fois', false],
			['Vaisselle', true]
		]);
	});

	it('offers undo only for the latest completion of the task', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);
		const first = await (await complete(alex.client, id)).json();
		wait(HOUR_MS);
		const second = await (await complete(alex.client, id, first.completionId)).json();

		expect((await readDay(alex.client)).doneToday.map(({ id, undoable }) => [id, undoable])).toEqual([
			[second.completionId, true],
			[first.completionId, false]
		]);
	});

	it('names every member when the household has more than two', async () => {
		const { alex, id: householdId } = await openHousehold();
		await db
			.insert(members)
			.values({ householdId, name: 'Robin', color: '#F28C6B', createdAt: new Date(Date.now() + 10) });
		const id = await addTask(alex.client, { shared: true, points: 20 });
		await complete(alex.client, id);

		expect((await readDay(alex.client)).doneToday[0]?.participantNames).toEqual(['Alex', 'Sam', 'Robin']);
		const { weekly } = await (await alex.client.api.history.$get()).json();
		expect(weekly.byMember.map((entry) => entry.points).sort()).toEqual([6, 6, 8]);
	});
});

describe('the boosts of the day', () => {
	const addBoost = async (client: Client, room: string | null, multiplier: number) => {
		const response = await client.api.boosts.$post({
			json: { title: 'Bonus', icon: 'flame', multiplier, room, endsAt: Date.now() + HOUR_MS }
		});
		expect(response.status).toBe(201);
		return (await response.json()).id;
	};

	it('multiplies the points of a matching task and lists the active boost', async () => {
		const { alex } = await openHousehold();
		await addTask(alex.client);
		const boost = await addBoost(alex.client, null, 2);

		const day = await readDay(alex.client);

		expect(day.boosts.map(({ id }) => id)).toEqual([boost]);
		expect(day.dueToday[0]).toMatchObject({ boostMultiplier: 2, boostedPoints: 20 });
	});

	it('leaves a task of another room at its normal points', async () => {
		const { alex } = await openHousehold();
		await addTask(alex.client);
		await addBoost(alex.client, 'Salon', 3);

		const day = await readDay(alex.client);

		expect(day.dueToday[0]).toMatchObject({ boostMultiplier: 1, boostedPoints: 10 });
	});
});
