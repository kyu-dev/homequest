import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { connect, db, dishes, openHousehold } from '../../../test/household.ts';
import {
	addTask,
	complete,
	freezeClock,
	readDay,
	readStreak,
	readTask,
	setActive,
	setShared,
	undo
} from '../../../test/tasks.ts';
import { taskCompletions } from '../../lib/db/schema.ts';

freezeClock();

describe('effort levels', () => {
	it('creates a task at each level', async () => {
		const { alex } = await openHousehold();
		for (const points of [5, 10, 20, 30]) {
			const id = await addTask(alex.client, { points });
			expect((await readTask(alex.client, id)).points).toBe(points);
		}
	});

	it('refuses points outside the levels', async () => {
		const { alex } = await openHousehold();
		for (const points of [0, 7, 15, 25, 100]) {
			const response = await alex.client.api.tasks.$post({ json: { ...dishes, points } });
			expect(response.status).toBe(400);
			expect(await response.json()).toEqual({ error: 'Points : choisis un niveau d’effort.' });
		}
	});

	it('refuses an edit that keeps legacy points from a tab opened before the update', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);

		const response = await alex.client.api.tasks[':id'].$put({
			param: { id },
			json: { ...dishes, points: 15, seenDueOn: '2026-03-10' }
		});
		expect(response.status).toBe(400);
		expect((await readTask(alex.client, id)).points).toBe(10);
	});
});

describe('editing a task', () => {
	it('saves the new title, points and rhythm', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);

		const response = await alex.client.api.tasks[':id'].$put({
			param: { id },
			json: {
				...dishes,
				title: 'Vaisselle du soir',
				points: 20,
				recurrence: { type: 'every_n_days', interval: 2 },
				seenDueOn: '2026-03-10'
			}
		});
		expect(response.status).toBe(200);

		expect(await readTask(alex.client, id)).toMatchObject({
			title: 'Vaisselle du soir',
			points: 20,
			nextDueOn: '2026-03-10',
			recurrenceLabel: 'Tous les 2 jours'
		});
	});

	it('refuses an edit from a form opened before the task was done', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const seenDueOn = (await readTask(alex.client, id)).nextDueOn;
		await complete(alex.client, id);

		const response = await alex.client.api.tasks[':id'].$put({
			param: { id },
			json: { ...dishes, title: 'Titre périmé', seenDueOn }
		});
		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({
			error: 'Cette tâche a changé entre-temps. Recharge-la avant de la modifier.'
		});

		expect(await readTask(alex.client, id)).toMatchObject({ title: 'Vaisselle', nextDueOn: '2026-03-11' });
		expect(await readPot()).toBe(10);
	});

	it('never reopens a task completed while the edit was in flight', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client);

		const [edited, completed] = await Promise.all([
			alex.client.api.tasks[':id'].$put({ param: { id }, json: { ...dishes, seenDueOn: '2026-03-10' } }),
			complete(sam.client, id)
		]);

		expect(completed.status).toBe(200);
		expect([200, 409]).toContain(edited.status);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, id))).toBe(1);
		expect(await readPot()).toBe(10);
		expect((await readTask(alex.client, id)).nextDueOn).toBe('2026-03-11');
	});
});

describe('archiving and reactivating a task', () => {
	it('brings an overdue task back to today', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client, { startOn: '2026-03-08' });

		await setActive(alex.client, id, false);
		expect(await readTask(alex.client, id)).toMatchObject({ active: false, nextDueOn: '2026-03-08' });

		await setActive(alex.client, id, true);
		expect(await readTask(alex.client, id)).toMatchObject({ active: true, nextDueOn: '2026-03-10' });
	});

	it('keeps the planned date of a task that is not overdue', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client, { startOn: '2026-03-12' });

		await setActive(alex.client, id, false);
		await setActive(alex.client, id, true);

		expect(await readTask(alex.client, id)).toMatchObject({ active: true, nextDueOn: '2026-03-12' });
	});
});

describe('deleting a task', () => {
	it('hides a task that was never done everywhere', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);

		expect((await alex.client.api.tasks[':id'].$delete({ param: { id } })).status).toBe(200);
		expect((await alex.client.api.tasks[':id'].$get({ param: { id } })).status).toBe(404);
		expect((await (await alex.client.api.tasks.$get()).json()).tasks).toEqual([]);
		expect((await alex.client.api.tasks[':id'].$delete({ param: { id } })).status).toBe(404);
	});

	it('keeps the completions, the points, the streak and the history of a task done once', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client, { recurrence: { type: 'once' } });
		await complete(alex.client, id);

		expect((await alex.client.api.tasks[':id'].$delete({ param: { id } })).status).toBe(200);

		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, id))).toBe(1);
		expect(await readPot()).toBe(10);
		expect(await readStreak(alex.client)).toBe(1);
		expect((await (await alex.client.api.tasks.$get()).json()).tasks).toEqual([]);
		expect((await readDay(alex.client)).doneToday).toMatchObject([{ title: 'Vaisselle' }]);
		const history = await (await alex.client.api.history.$get()).json();
		expect(history.days[0]?.events).toMatchObject([{ kind: 'task', title: 'Vaisselle', points: 10 }]);
	});

	it('drops a recurring task from the upcoming lists but not from today’s history', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);
		await alex.client.api.tasks[':id'].$delete({ param: { id } });

		const day = await readDay(alex.client);
		expect([...day.overdue, ...day.dueToday, ...day.soon]).toEqual([]);
	});

	it('refuses to complete, edit or archive a deleted task', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		await alex.client.api.tasks[':id'].$delete({ param: { id } });

		expect((await complete(alex.client, id)).status).toBe(404);
		expect(
			(
				await alex.client.api.tasks[':id'].$put({
					param: { id },
					json: { ...dishes, title: 'Zombie', seenDueOn: '2026-03-10' }
				})
			).status
		).toBe(404);
		expect((await setActive(alex.client, id, true)).status).toBe(404);
		expect(await readPot()).toBe(0);
	});

	it('undoes the completion of a deleted task without bringing the task back', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const { completionId } = await (await complete(alex.client, id)).json();
		await alex.client.api.tasks[':id'].$delete({ param: { id } });

		expect((await undo(alex.client, completionId)).status).toBe(200);

		expect(await readPot()).toBe(0);
		expect(await readStreak(alex.client)).toBe(0);
		expect((await (await alex.client.api.tasks.$get()).json()).tasks).toEqual([]);
		const day = await readDay(alex.client);
		expect([...day.overdue, ...day.dueToday, ...day.soon, ...day.doneToday]).toEqual([]);
	});

	it('never loses a completion that lands at the same moment', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);

		const [removed, completed] = await Promise.all([
			alex.client.api.tasks[':id'].$delete({ param: { id } }),
			complete(alex.client, id)
		]);

		const completions = await db.$count(taskCompletions, eq(taskCompletions.taskId, id));
		expect(removed.status).toBe(200);
		expect(completions).toBe(completed.status === 200 ? 1 : 0);
		expect(await readPot()).toBe(completions * 10);
	});
});

describe('a task for two', () => {
	it('is created and edited as shared, and shown as such', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client, { shared: true });
		expect((await readTask(alex.client, id)).shared).toBe(true);

		await alex.client.api.tasks[':id'].$put({
			param: { id },
			json: { ...dishes, shared: false, seenDueOn: '2026-03-10' }
		});
		expect((await readTask(alex.client, id)).shared).toBe(false);
	});

	it('stays shared when an older client edits it without the shared field', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client, { shared: true });
		const { room, icon, points, recurrence, startOn } = dishes;

		const response = await alex.client.api.tasks[':id'].$put({
			param: { id },
			json: { title: 'Vaisselle du soir', room, icon, points, recurrence, startOn, seenDueOn: '2026-03-10' }
		});

		expect(response.status).toBe(200);
		expect(await readTask(alex.client, id)).toMatchObject({ title: 'Vaisselle du soir', shared: true });
	});

	it('can be toggled, and is not shared by default', async () => {
		const { alex, sam } = await openHousehold();
		const id = await addTask(alex.client);
		expect((await readTask(alex.client, id)).shared).toBe(false);

		expect(await (await setShared(sam.client, id, true)).json()).toEqual({ shared: true });
		expect((await readTask(alex.client, id)).shared).toBe(true);
		expect((await (await alex.client.api.tasks.$get()).json()).tasks[0]?.shared).toBe(true);
	});

	it('keeps household B from sharing or unsharing a task of household A', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		const id = await addTask(a.alex.client);

		expect((await setShared(b.alex.client, id, true)).status).toBe(404);

		expect((await readTask(a.alex.client, id)).shared).toBe(false);
		expect((await setShared(a.alex.client, id, true)).status).toBe(200);
		expect((await setShared(b.alex.client, id, false)).status).toBe(404);
		expect((await readTask(a.alex.client, id)).shared).toBe(true);
	});
});

describe('isolation between households', () => {
	it('hides the tasks of household A from household B', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		const id = await addTask(a.alex.client);
		const { completionId } = await (await complete(a.alex.client, id)).json();
		const intruder = b.alex.client.api.tasks;

		expect((await (await intruder.$get()).json()).tasks).toEqual([]);
		expect((await readDay(b.alex.client)).doneToday).toEqual([]);

		const attempts = [
			intruder[':id'].$get({ param: { id } }),
			intruder[':id'].$put({ param: { id }, json: { ...dishes, title: 'Piratée', seenDueOn: '2026-03-10' } }),
			intruder[':id'].active.$put({ param: { id }, json: { active: false } }),
			intruder[':id'].$delete({ param: { id } }),
			complete(b.alex.client, id, completionId),
			undo(b.alex.client, completionId)
		];
		expect((await Promise.all(attempts)).map((response) => response.status)).toEqual([404, 404, 404, 404, 404, 404]);

		expect(await readTask(a.alex.client, id)).toMatchObject({ title: 'Vaisselle', active: true });
		expect(await a.readPot()).toBe(10);
		expect(await b.readPot()).toBe(0);
	});

	it('answers nothing without a session', async () => {
		expect((await connect().api.tasks.$get()).status).toBe(401);
		expect((await connect('better-auth.session_token=forged').api.tasks.$get()).status).toBe(401);
	});
});

it('explains an invalid form instead of saving it', async () => {
	const { alex } = await openHousehold();
	const response = await alex.client.api.tasks.$post({
		json: { ...dishes, recurrence: { type: 'weekly_days', days: [] } }
	});
	expect(response.status).toBe(400);
	expect(await response.json()).toEqual({ error: 'Choisis au moins un jour de la semaine.' });
	expect((await (await alex.client.api.tasks.$get()).json()).tasks).toEqual([]);
});
