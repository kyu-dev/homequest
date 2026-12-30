import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { db, openHousehold } from '../../../test/household.ts';
import {
	addTask,
	complete,
	DAY_MS,
	freezeClock,
	readDay,
	readStreak,
	skipNow,
	unskip,
	undo,
	wait
} from '../../../test/tasks.ts';
import { households, skipDays } from '../../lib/db/schema.ts';

freezeClock();

describe('the streak', () => {
	it('grows day after day and falls once a full day is missed', async () => {
		const { alex } = await openHousehold();
		const id = await addTask(alex.client);
		const first = await (await complete(alex.client, id)).json();
		wait(DAY_MS);
		await complete(alex.client, id, first.completionId);
		expect(await readStreak(alex.client)).toBe(2);

		wait(DAY_MS);
		expect(await readStreak(alex.client)).toBe(2);
		wait(DAY_MS);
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

describe('a skipped day and the streak', () => {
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
		const { alex, id: householdId } = await openHousehold();
		const id = await addTask(alex.client);
		await complete(alex.client, id);
		wait(DAY_MS);
		await skipNow(alex.client, id);
		await unskip(alex.client, id);

		expect(await db.$count(skipDays, eq(skipDays.householdId, householdId))).toBe(0);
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
		const { alex, sam, id: householdId } = await openHousehold();
		const first = await addTask(alex.client);
		const second = await addTask(alex.client, { title: 'Poubelles' });

		await Promise.all([skipNow(alex.client, first), skipNow(sam.client, second), skipNow(alex.client, first)]);

		expect(await db.$count(skipDays, eq(skipDays.householdId, householdId))).toBe(1);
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
