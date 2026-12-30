import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { db, dishes, openHousehold } from '../../../test/household.ts';
import {
	addTask,
	complete,
	freezeClock,
	HOUR_MS,
	readDay,
	readStreak,
	readTask,
	skip,
	unskip,
	wait
} from '../../../test/tasks.ts';
import { taskCompletions, tasks } from '../../lib/db/schema.ts';

freezeClock();

const everyThreeDays = { recurrence: { type: 'every_n_days', interval: 3 } } as const;

describe('skipping the current occurrence', () => {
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
		const id = await addTask(alex.client, everyThreeDays);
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
