import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import type { TaskInput } from '@homequest/domain';
import { connect, db, dishes, openHousehold, type Client } from '../../../test/household.ts';
import { households, members, skipDays, taskCompletions, tasks } from '../../lib/db/schema.ts';

const TUESDAY_NOON = new Date('2026-03-10T11:00:00Z');
const HOUR_MS = 60 * 60 * 1000;

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: TUESDAY_NOON });
});

afterEach(() => {
	vi.useRealTimers();
});

const wait = (ms: number) => vi.setSystemTime(Date.now() + ms);

async function addTask(client: Client, changes: Partial<TaskInput> = {}) {
	const response = await client.api.tasks.$post({ json: { ...dishes, ...changes } });
	expect(response.status).toBe(201);
	return (await response.json()).id;
}

const readTask = async (client: Client, id: string) =>
	(await (await client.api.tasks[':id'].$get({ param: { id } })).json()).task;
const readDay = async (client: Client) => (await client.api.tasks.today.$get()).json();
const readStreak = async (client: Client) => (await (await client.api.household.$get()).json()).household.streak;

const complete = (client: Client, id: string, lastCompletionId: string | null = null) =>
	client.api.tasks[':id'].complete.$post({ param: { id }, json: { lastCompletionId } });

const undo = (client: Client, id: string) => client.api.tasks.completions[':id'].$delete({ param: { id } });

describe('completing a task', () => {
	it('credits the pot, starts the streak and plans the next time', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client, { recurrence: { type: 'every_n_days', interval: 3 } });

		expect(await (await complete(alex.client, id)).json()).toMatchObject({
			title: 'Vaisselle',
			points: 10,
			credited: true
		});

		expect(await readPot()).toBe(10);
		expect((await readTask(sam.client, id)).nextDueOn).toBe('2026-03-13');
		expect(await readStreak(sam.client)).toBe(1);
		expect((await readDay(sam.client)).doneToday).toMatchObject([
			{ title: 'Vaisselle', memberName: 'Alex', undoable: true }
		]);
	});

	it('credits once when the same request is sent twice', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);

		const first = await (await complete(alex.client, id)).json();
		const second = await (await complete(alex.client, id)).json();

		expect(second).toEqual({ ...first, credited: false });
		expect(await readPot()).toBe(10);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, id))).toBe(1);
	});

	it('credits once when both partners tap at the same moment', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client);

		const replies = await Promise.all(
			[alex, sam, alex, sam].map(async ({ client }) => (await complete(client, id)).json())
		);

		expect(replies.filter((reply) => reply.credited)).toHaveLength(1);
		expect(new Set(replies.map((reply) => reply.completionId)).size).toBe(1);
		expect(await readPot()).toBe(10);
	});

	it('credits a one-off task once, then archives it', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client, { recurrence: { type: 'once' } });

		await complete(alex.client, id);
		expect(await (await complete(alex.client, id)).json()).toMatchObject({ credited: false });

		expect((await readTask(alex.client, id)).active).toBe(false);
		expect(await readPot()).toBe(10);
	});

	it('still allows a second round the same day once the first is seen', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		await complete(alex.client, id);
		wait(HOUR_MS);

		const [seen] = (await readDay(alex.client)).soon;
		expect(seen?.lastCompletionId).toBeTypeOf('string');
		expect(await (await complete(alex.client, id, seen?.lastCompletionId ?? null)).json()).toMatchObject({
			credited: true
		});
		expect(await readPot()).toBe(20);
	});

	it('refuses an archived task', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		await alex.client.api.tasks[':id'].active.$put({ param: { id }, json: { active: false } });

		expect((await complete(alex.client, id)).status).toBe(409);
		expect(await readPot()).toBe(0);
	});

	it('counts the day in the timezone of the household', async () => {
		vi.setSystemTime(new Date('2026-03-10T23:30:00Z'));
		const paris = await openHousehold({ timezone: 'Europe/Paris' });
		const montreal = await openHousehold({ timezone: 'America/Montreal' });
		const parisTask = await addTask(paris.alex.client);
		const montrealTask = await addTask(montreal.alex.client);

		await complete(paris.alex.client, parisTask);
		await complete(montreal.alex.client, montrealTask);

		expect((await readTask(paris.alex.client, parisTask)).nextDueOn).toBe('2026-03-12');
		expect((await readTask(montreal.alex.client, montrealTask)).nextDueOn).toBe('2026-03-11');
	});
});

describe('the streak', () => {
	it('grows day after day and falls once a full day is missed', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);
		const first = await (await complete(alex.client, id)).json();
		wait(24 * HOUR_MS);
		await complete(alex.client, id, first.completionId);
		expect(await readStreak(alex.client)).toBe(2);

		wait(24 * HOUR_MS);
		expect(await readStreak(alex.client)).toBe(2);
		wait(24 * HOUR_MS);
		expect(await readStreak(alex.client)).toBe(0);
	});
});

describe('a streak left behind by an interrupted request', () => {
	const breakStreak = (householdId: string, streakCount: number) =>
		db.update(households).set({ streakCount, lastActivityDate: '2026-03-10' }).where(eq(households.id, householdId));

	it('is repaired when the completion is sent again', async () => {
		const { id: householdId, alex } = await openHousehold();
		const id = await addTask(alex.client);
		await complete(alex.client, id);
		await breakStreak(householdId, 0);

		expect(await (await complete(alex.client, id)).json()).toMatchObject({ credited: false });

		expect(await readStreak(alex.client)).toBe(1);
	});

	it('is repaired when the undo is sent again', async () => {
		const { id: householdId, alex } = await openHousehold();
		const { completionId } = await (await complete(alex.client, await addTask(alex.client))).json();
		await undo(alex.client, completionId);
		await breakStreak(householdId, 1);

		expect((await undo(alex.client, completionId)).status).toBe(404);

		expect(await readStreak(alex.client)).toBe(0);
	});
});

describe('undoing a completion', () => {
	it('gives back the due date, the points and the streak', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client, { recurrence: { type: 'once' } });
		const { completionId } = await (await complete(alex.client, id)).json();

		expect((await undo(sam.client, completionId)).status).toBe(200);

		expect(await readTask(alex.client, id)).toMatchObject({ active: true, nextDueOn: '2026-03-10' });
		expect(await readPot()).toBe(0);
		expect(await readStreak(alex.client)).toBe(0);
	});

	it('takes the points back once, even with two taps at the same moment', async () => {
		const { alex, sam, readPot } = await openHousehold({ points: 50 });
		const id = await addTask(alex.client);
		const { completionId } = await (await complete(alex.client, id)).json();

		await Promise.all([undo(alex.client, completionId), undo(sam.client, completionId)]);

		expect(await readPot()).toBe(50);
	});

	it('is refused after 24 hours', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const { completionId } = await (await complete(alex.client, id)).json();

		wait(24 * HOUR_MS + 1);

		expect((await undo(alex.client, completionId)).status).toBe(409);
		expect(await readPot()).toBe(10);
	});

	it('only concerns the latest completion of the task', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const first = await (await complete(alex.client, id)).json();
		wait(HOUR_MS);
		await complete(alex.client, id, first.completionId);

		expect((await undo(alex.client, first.completionId)).status).toBe(409);
		expect(await readPot()).toBe(20);
	});

	it('is offered only for the latest completion of the task', async () => {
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

	it('keeps the points and the due date in line when the other partner completes the next round meanwhile', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const first = await (await complete(alex.client, id)).json();
		wait(HOUR_MS);

		await Promise.all([undo(alex.client, first.completionId), complete(sam.client, id, first.completionId)]);

		const completions = await db.$count(taskCompletions, eq(taskCompletions.taskId, id));
		expect(await readPot()).toBe(completions * 10);
		expect((await readTask(alex.client, id)).nextDueOn).toBe(completions === 0 ? '2026-03-10' : '2026-03-11');
	});

	it('never leaves a negative pot when the points are already spent', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const { completionId } = await (await complete(alex.client, id)).json();
		const reward = await (
			await alex.client.api.rewards.$post({ json: { title: 'Café', icon: 'coffee', costPoints: 8 } })
		).json();
		await alex.client.api.rewards[':id'].redeem.$post({ param: { id: reward.id }, json: { lastRedemptionId: null } });
		expect(await readPot()).toBe(2);

		await undo(alex.client, completionId);

		expect(await readPot()).toBe(0);
	});
});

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

	it('credits the points of the level on completion', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client, { points: 30 });

		expect(await (await complete(alex.client, id)).json()).toMatchObject({ points: 30, credited: true });
		expect(await readPot()).toBe(30);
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
	const setActive = (client: Client, id: string, active: boolean) =>
		client.api.tasks[':id'].active.$put({ param: { id }, json: { active } });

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
		expect((await alex.client.api.tasks[':id'].active.$put({ param: { id }, json: { active: true } })).status).toBe(
			404
		);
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

const skip = (client: Client, id: string, seenDueOn = '2026-03-10', lastCompletionId: string | null = null) =>
	client.api.tasks[':id'].skip.$post({ param: { id }, json: { seenDueOn, lastCompletionId } });
const unskip = (client: Client, id: string) => client.api.tasks[':id'].skip.$delete({ param: { id } });

describe('skipping the current occurrence', () => {
	const everyThreeDays = { recurrence: { type: 'every_n_days', interval: 3 } } as const;

	it('moves the next time forward like a completion, without points or completion', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client, everyThreeDays);

		expect(await (await skip(alex.client, id)).json()).toEqual({
			title: 'Vaisselle',
			skipped: true,
			nextDueOn: '2026-03-13'
		});

		expect((await readTask(sam.client, id)).nextDueOn).toBe('2026-03-13');
		expect(await readPot()).toBe(0);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, id))).toBe(0);
		const day = await readDay(sam.client);
		expect([...day.overdue, ...day.dueToday]).toEqual([]);
		expect(day.doneToday).toEqual([]);
		expect((await (await alex.client.api.history.$get()).json()).days).toEqual([]);
	});

	it('neither adds to nor breaks the streak', async () => {
		const { alex } = await openHousehold();
		const other = await addTask(alex.client, { title: 'Poubelles' });
		const id = await addTask(alex.client, everyThreeDays);
		await complete(alex.client, other);

		await skip(alex.client, id);
		expect(await readStreak(alex.client)).toBe(1);

		wait(24 * HOUR_MS);
		await skip(alex.client, other);
		expect(await readStreak(alex.client)).toBe(1);
	});

	it('refuses a one-off task, a task not due yet, an archived task and a stale screen', async () => {
		const { alex } = await openHousehold();
		const once = await addTask(alex.client, { recurrence: { type: 'once' } });
		const later = await addTask(alex.client, { startOn: '2026-03-12' });
		const archived = await addTask(alex.client);
		await alex.client.api.tasks[':id'].active.$put({ param: { id: archived }, json: { active: false } });
		const stale = await addTask(alex.client);

		expect((await skip(alex.client, once)).status).toBe(409);
		expect((await skip(alex.client, later, '2026-03-12')).status).toBe(409);
		expect((await skip(alex.client, archived)).status).toBe(409);
		expect((await skip(alex.client, stale, '2026-03-01')).status).toBe(409);
		expect((await readTask(alex.client, later)).nextDueOn).toBe('2026-03-12');
	});

	it('refuses a deleted task', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);
		await alex.client.api.tasks[':id'].$delete({ param: { id } });

		expect((await skip(alex.client, id)).status).toBe(404);
	});

	it('advances once when the same request is sent twice', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client, everyThreeDays);

		await skip(alex.client, id);
		expect(await (await skip(alex.client, id)).json()).toMatchObject({ skipped: false, nextDueOn: '2026-03-13' });

		expect((await readTask(alex.client, id)).nextDueOn).toBe('2026-03-13');
	});

	it('advances once when both partners skip at the same moment', async () => {
		const { alex, sam } = await openHousehold();
		const id = await addTask(alex.client, everyThreeDays);

		const replies = await Promise.all(
			[alex, sam, alex, sam].map(async ({ client }) => (await skip(client, id)).json())
		);

		expect(replies.filter((reply) => 'skipped' in reply && reply.skipped)).toHaveLength(1);
		expect((await readTask(alex.client, id)).nextDueOn).toBe('2026-03-13');
	});

	it('lets only one of a skip and a completion of the same occurrence through', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client, everyThreeDays);

		const [skipped, completed] = await Promise.all([
			skip(alex.client, id),
			sam.client.api.tasks[':id'].complete.$post({
				param: { id },
				json: { lastCompletionId: null, seenDueOn: '2026-03-10' }
			})
		]);

		expect([skipped.status, completed.status].sort()).toEqual([200, 409]);
		const completions = await db.$count(taskCompletions, eq(taskCompletions.taskId, id));
		expect(completions).toBe(completed.status === 200 ? 1 : 0);
		expect(await readPot()).toBe(completions * 10);
		expect((await readTask(alex.client, id)).nextDueOn).toBe('2026-03-13');
	});

	it('refuses a completion from a screen that predates the skip', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client, everyThreeDays);
		await skip(alex.client, id);

		const response = await alex.client.api.tasks[':id'].complete.$post({
			param: { id },
			json: { lastCompletionId: null, seenDueOn: '2026-03-10' }
		});

		expect(response.status).toBe(409);
		expect(await readPot()).toBe(0);
	});
});

describe('undoing a skip', () => {
	it('gives back the occurrence', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client, { recurrence: { type: 'every_n_days', interval: 3 } });
		await skip(alex.client, id);

		expect((await unskip(alex.client, id)).status).toBe(200);

		expect((await readTask(alex.client, id)).nextDueOn).toBe('2026-03-10');
		expect((await readDay(alex.client)).dueToday).toHaveLength(1);
		expect((await skip(alex.client, id)).status).toBe(200);
	});

	it('undoes once, even with two taps at the same moment', async () => {
		const { alex, sam } = await openHousehold();
		const id = await addTask(alex.client);
		await skip(alex.client, id);

		const replies = await Promise.all([unskip(alex.client, id), unskip(sam.client, id)]);

		expect(replies.map((reply) => reply.status).sort()).toEqual([200, 409]);
		expect((await readTask(alex.client, id)).nextDueOn).toBe('2026-03-10');
	});

	it('is refused after 24 hours, once the task was done or edited, and when nothing was skipped', async () => {
		const { alex } = await openHousehold();
		const late = await addTask(alex.client);
		const done = await addTask(alex.client);
		const edited = await addTask(alex.client);
		const untouched = await addTask(alex.client);
		await skip(alex.client, late);
		await skip(alex.client, done);
		await skip(alex.client, edited);
		await alex.client.api.tasks[':id'].$put({
			param: { id: edited },
			json: { ...dishes, seenDueOn: '2026-03-11', startOn: '2026-03-11' }
		});
		const [seen] = (await readDay(alex.client)).soon;
		await complete(alex.client, done, seen?.lastCompletionId ?? null);

		expect((await unskip(alex.client, done)).status).toBe(409);
		expect((await unskip(alex.client, edited)).status).toBe(409);
		expect((await unskip(alex.client, untouched)).status).toBe(409);
		wait(25 * HOUR_MS);
		expect((await unskip(alex.client, late)).status).toBe(409);
		expect((await readTask(alex.client, late)).nextDueOn).toBe('2026-03-11');
	});

	it('offers the skip only on recurring tasks', async () => {
		const { alex } = await openHousehold();
		await addTask(alex.client);
		await addTask(alex.client, { title: 'Une fois', recurrence: { type: 'once' } });

		const day = await readDay(alex.client);
		expect(day.dueToday.map(({ title, recurring }) => [title, recurring])).toEqual([
			['Une fois', false],
			['Vaisselle', true]
		]);
	});
});

const setShared = (client: Client, id: string, shared: boolean) =>
	client.api.tasks[':id'].shared.$put({ param: { id }, json: { shared } });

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

	it('credits the common pot once, whoever ticks it, and names both in the day and the journal', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client, { shared: true });

		await complete(sam.client, id);

		expect(await readPot()).toBe(10);
		expect((await readDay(alex.client)).doneToday).toMatchObject([
			{ shared: true, memberName: 'Sam', participantNames: ['Alex', 'Sam'] }
		]);
		const history = await (await alex.client.api.history.$get()).json();
		expect(history.days[0]?.events).toMatchObject([{ kind: 'task', participantNames: ['Alex', 'Sam'], points: 10 }]);
		expect(history.weekly.byMember).toEqual(
			expect.arrayContaining([
				{ memberId: alex.id, tasksDone: 1, points: 5 },
				{ memberId: sam.id, tasksDone: 1, points: 5 }
			])
		);
		expect(history.weekly.tasksDone).toBe(1);
		expect(history.weekly.pointsEarned).toBe(10);
	});

	it('credits once when both partners tick it at the same moment', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client, { shared: true });

		const replies = await Promise.all(
			[alex, sam, sam, alex].map(async ({ client }) => (await complete(client, id)).json())
		);

		expect(replies.filter((reply) => reply.credited)).toHaveLength(1);
		expect(await readPot()).toBe(10);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, id))).toBe(1);
	});

	it('keeps the completion shared when it is toggled back afterwards, and undoes like any other', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client, { shared: true });
		const { completionId } = await (await complete(alex.client, id)).json();
		await setShared(alex.client, id, false);

		expect((await readDay(alex.client)).doneToday).toMatchObject([{ shared: true }]);
		expect((await undo(alex.client, completionId)).status).toBe(200);
		expect(await readPot()).toBe(0);
	});

	it('records on the completion the state the task had, even when toggled at the same moment', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client, { shared: true });

		await Promise.all([setShared(alex.client, id, false), complete(alex.client, id)]);

		const [completion] = await db.select().from(taskCompletions).where(eq(taskCompletions.taskId, id));
		expect(completion).toBeDefined();
		expect(await readPot()).toBe(10);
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

describe('a skipped day and the streak', () => {
	const DAY_MS = 24 * HOUR_MS;

	async function skipNow(client: Client, id: string) {
		const day = await readDay(client);
		const task = [...day.overdue, ...day.dueToday, ...day.soon].find((card) => card.id === id);
		return skip(client, id, task?.nextDueOn, task?.lastCompletionId ?? null);
	}

	it('neither cuts nor extends the streak: done, only task skipped, done makes 2', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);
		await complete(alex.client, id);

		wait(DAY_MS);
		await skipNow(alex.client, id);
		expect(await readStreak(alex.client)).toBe(1);

		wait(DAY_MS);
		expect(await readStreak(alex.client)).toBe(1);
		const [seen] = (await readDay(alex.client)).dueToday;
		await complete(alex.client, id, seen?.lastCompletionId ?? null);
		expect(await readStreak(alex.client)).toBe(2);
	});

	it('keeps the streak alive the day after a skip, and lets it die when two days pass', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);
		await complete(alex.client, id);
		wait(DAY_MS);
		await skipNow(alex.client, id);

		wait(DAY_MS);
		expect(await readStreak(alex.client)).toBe(1);
		wait(DAY_MS);
		expect(await readStreak(alex.client)).toBe(0);
	});

	it('gives the day back when the skip is undone, so the streak is cut again', async () => {
		const { alex, ...household } = await openHousehold();
		const id = await addTask(alex.client);
		await complete(alex.client, id);
		wait(DAY_MS);
		await skipNow(alex.client, id);
		await unskip(alex.client, id);

		expect(await db.$count(skipDays, eq(skipDays.householdId, household.id))).toBe(0);
		wait(DAY_MS);
		expect(await readStreak(alex.client)).toBe(0);
	});

	it('keeps the day while another task of the household is still skipped that day', async () => {
		const { alex } = await openHousehold();
		const first = await addTask(alex.client);
		const second = await addTask(alex.client, { title: 'Poubelles' });
		await complete(alex.client, first);
		await complete(alex.client, second);
		wait(DAY_MS);
		await skipNow(alex.client, first);
		await skipNow(alex.client, second);

		await unskip(alex.client, first);
		wait(DAY_MS);
		expect(await readStreak(alex.client)).toBe(1);

		wait(-DAY_MS);
		await unskip(alex.client, second);
		wait(DAY_MS);
		expect(await readStreak(alex.client)).toBe(0);
	});

	it('records one skip day, even with simultaneous skips of several tasks', async () => {
		const { alex, sam, ...household } = await openHousehold();
		const first = await addTask(alex.client);
		const second = await addTask(alex.client, { title: 'Poubelles' });

		await Promise.all([skipNow(alex.client, first), skipNow(sam.client, second), skipNow(alex.client, first)]);

		expect(await db.$count(skipDays, eq(skipDays.householdId, household.id))).toBe(1);
	});

	it('does not touch the streak of another household', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		const idA = await addTask(a.alex.client);
		const idB = await addTask(b.alex.client);
		await complete(a.alex.client, idA);
		await complete(b.alex.client, idB);
		wait(DAY_MS);

		await skipNow(a.alex.client, idA);
		wait(DAY_MS);

		expect(await readStreak(a.alex.client)).toBe(1);
		expect(await readStreak(b.alex.client)).toBe(0);
		expect(await db.$count(skipDays, eq(skipDays.householdId, a.id))).toBe(1);
		expect(await db.$count(skipDays, eq(skipDays.householdId, b.id))).toBe(0);
	});
});

describe('isolation of the skip', () => {
	it('keeps household B from skipping or restoring a task of household A', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		const id = await addTask(a.alex.client);
		const intruder = b.alex.client;

		expect((await skip(intruder, id)).status).toBe(404);
		await skip(a.alex.client, id);
		expect((await unskip(intruder, id)).status).toBe(404);

		expect((await readTask(a.alex.client, id)).nextDueOn).toBe('2026-03-11');
		const row = await db.query.tasks.findFirst({ where: eq(tasks.id, id) });
		expect(row?.skippedFromOn).toBe('2026-03-10');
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
		expect((await connect('forged.token').api.tasks.$get()).status).toBe(401);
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
