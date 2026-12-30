import { describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { db, openHousehold } from '../../../test/household.ts';
import {
	addReward,
	addTask,
	complete,
	DAY_MS,
	freezeClock,
	HOUR_MS,
	readDay,
	readStreak,
	readTask,
	redeem,
	setActive,
	undo,
	wait
} from '../../../test/tasks.ts';
import { rewardRedemptions, taskCompletions } from '../../lib/db/schema.ts';

freezeClock();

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

	it('credits the points of the effort level', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client, { points: 30 });

		expect(await (await complete(alex.client, id)).json()).toMatchObject({ points: 30, credited: true });
		expect(await readPot()).toBe(30);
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

		wait(DAY_MS + 1);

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

	it('still undoes when the pot holds exactly the points the completion gave', async () => {
		const { alex, readPot } = await openHousehold({ points: 5 });
		const id = await addTask(alex.client);
		const { completionId } = await (await complete(alex.client, id)).json();
		const reward = await addReward(alex.client, 5);
		await redeem(alex.client, reward);
		expect(await readPot()).toBe(10);

		expect((await undo(alex.client, completionId)).status).toBe(200);

		expect(await readPot()).toBe(0);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, id))).toBe(0);
	});

	it('removes the points of a weekly task ticked before its day', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client, { recurrence: { type: 'weekly_days', days: [3] }, startOn: '2026-03-11' });
		const { completionId } = await (await complete(alex.client, id)).json();

		const undone = await undo(alex.client, completionId);

		expect([undone.status, await readPot()]).toEqual([200, 0]);
	});

	it('removes the points of a one-off task reactivated before the undo', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client, { recurrence: { type: 'once' } });
		const { completionId } = await (await complete(alex.client, id)).json();
		await setActive(alex.client, id, true);

		const undone = await undo(alex.client, completionId);

		expect([undone.status, await readPot()]).toEqual([200, 0]);
	});

	it('removes the points once when a task ticked early is undone twice at the same moment', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client, { recurrence: { type: 'weekly_days', days: [3] }, startOn: '2026-03-11' });
		const { completionId } = await (await complete(alex.client, id)).json();

		await Promise.all([undo(alex.client, completionId), undo(sam.client, completionId)]);

		expect(await readPot()).toBe(0);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, id))).toBe(0);
	});

	it('takes the latest of two completions made in the same millisecond', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const first = await (await complete(alex.client, id)).json();
		const second = await (await complete(alex.client, id, first.completionId)).json();

		expect((await undo(alex.client, first.completionId)).status).toBe(409);
		expect((await undo(alex.client, second.completionId)).status).toBe(200);

		expect(await readPot()).toBe(10);
	});
});

describe('undoing a completion whose points were spent', () => {
	it('is refused and changes nothing', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const { completionId } = await (await complete(alex.client, id)).json();
		const reward = await addReward(alex.client, 8);
		await redeem(alex.client, reward);
		expect(await readPot()).toBe(2);

		const response = await undo(alex.client, completionId);

		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({ error: 'Ces points sont déjà dépensés.' });
		expect(await readPot()).toBe(2);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, id))).toBe(1);
		expect((await readTask(alex.client, id)).nextDueOn).toBe('2026-03-11');
		expect(await readStreak(alex.client)).toBe(1);
		expect(await db.$count(rewardRedemptions, eq(rewardRedemptions.rewardId, reward))).toBe(1);
	});

	it('blames the order, not the points, when an older completion is undone after spending', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const first = await (await complete(alex.client, id)).json();
		wait(HOUR_MS);
		await complete(alex.client, id, first.completionId);
		await redeem(alex.client, await addReward(alex.client, 20));

		const response = await undo(alex.client, first.completionId);

		expect([response.status, await response.json()]).toEqual([
			409,
			{ error: 'Seule la dernière complétion de cette tâche peut être annulée.' }
		]);
		expect(await readPot()).toBe(0);
	});

	it('cannot be repeated to unlock a reward for free', async () => {
		const { alex, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const { completionId } = await (await complete(alex.client, id)).json();
		const reward = await addReward(alex.client, 10);
		await redeem(alex.client, reward);

		expect((await undo(alex.client, completionId)).status).toBe(409);
		expect((await undo(alex.client, completionId)).status).toBe(409);

		expect(await readPot()).toBe(0);
		expect(await db.$count(taskCompletions, eq(taskCompletions.taskId, id))).toBe(1);
		expect(await db.$count(rewardRedemptions, eq(rewardRedemptions.rewardId, reward))).toBe(1);
	});

	it('never lets an undo and a redeem unlock a reward for free', async () => {
		const { alex, sam, readPot } = await openHousehold();
		const id = await addTask(alex.client);
		const { completionId } = await (await complete(alex.client, id)).json();
		const reward = await addReward(alex.client, 10);

		const [undone, redeemed] = await Promise.all([undo(alex.client, completionId), redeem(sam.client, reward)]);

		expect([undone.status, redeemed.status].sort()).toEqual([200, 409]);
		const completions = await db.$count(taskCompletions, eq(taskCompletions.taskId, id));
		const redemptions = await db.$count(rewardRedemptions, eq(rewardRedemptions.rewardId, reward));
		expect(completions).toBe(redemptions);
		expect(await readPot()).toBe(0);
	});
});

describe('a shared completion', () => {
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
		await alex.client.api.tasks[':id'].shared.$put({ param: { id }, json: { shared: false } });

		expect((await readDay(alex.client)).doneToday).toMatchObject([{ shared: true }]);
		expect((await undo(alex.client, completionId)).status).toBe(200);
		expect(await readPot()).toBe(0);
	});
});
