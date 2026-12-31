import { createScheduledController } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import { db, openHousehold, type Client } from '../../../test/household.ts';
import { planSlot, readQuest, readSlotDays, readSlots, setSchedule, wakeUp } from '../../../test/quests.ts';
import { addTask, freezeClock, HOUR_MS, setActive, wait } from '../../../test/tasks.ts';
import worker from '../../index.ts';
import { members, quests } from '../../lib/db/schema.ts';

freezeClock();

const SUNDAY = '2026-03-15';

async function addTwoTasks(client: Client) {
	await addTask(client, { title: 'Vaisselle', room: 'Cuisine' });
	await addTask(client, { title: 'Aspirateur', room: 'Salon' });
}

describe('drawing the week', () => {
	it('plans the rest of the week the first time, then leaves it alone', async () => {
		const { id } = await openHousehold();

		await wakeUp();

		const planned = await readSlotDays(id);
		expect(planned).toHaveLength(3);
		for (const day of planned) expect(day >= '2026-03-10' && day <= SUNDAY).toBe(true);
		await wakeUp(() => 0.99);
		expect(await readSlotDays(id)).toEqual(planned);
	});

	it('draws the next week once it is Monday where the household lives', async () => {
		const paris = await openHousehold({ timezone: 'Europe/Paris' });
		const montreal = await openHousehold({ timezone: 'America/Montreal' });
		for (const { id } of [paris, montreal]) await setSchedule(id, { questsDrawnUntil: SUNDAY });

		vi.setSystemTime(new Date('2026-03-15T10:15:00Z'));
		await wakeUp(() => 0.99);
		expect([await readSlotDays(paris.id), await readSlotDays(montreal.id)]).toEqual([[], []]);

		vi.setSystemTime(new Date('2026-03-15T23:15:00Z'));
		await wakeUp();
		expect(await readSlotDays(paris.id)).toHaveLength(4);
		expect(await readSlotDays(montreal.id)).toEqual([]);
	});

	it('plans nothing for a household that wants no quest', async () => {
		const { id } = await openHousehold();
		await setSchedule(id, { questPace: 'off' });

		await wakeUp();

		expect(await readSlotDays(id)).toEqual([]);
	});

	it('goes on with the other households when one fails', async () => {
		const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
		const broken = await openHousehold({ timezone: 'Mars/Olympus' });
		const { id } = await openHousehold();

		await wakeUp();

		expect(await readSlotDays(broken.id)).toEqual([]);
		expect(await readSlotDays(id)).toHaveLength(3);
		expect(logged).toHaveBeenCalled();
		logged.mockRestore();
		await setSchedule(broken.id, { questPace: 'off' });
	});
});

describe('starting a quest', () => {
	it('keeps it secret until its time, then opens it for the whole household', async () => {
		const { id, alex, sam } = await openHousehold();
		await setSchedule(id, { questsDrawnUntil: SUNDAY });
		await addTwoTasks(alex.client);
		await planSlot(id);

		await wakeUp();
		expect(await readQuest(alex.client)).toBeNull();

		wait(HOUR_MS);
		await wakeUp();
		expect(await readQuest(alex.client)).toMatchObject({
			title: 'Coup de feu',
			goal: '2 tâches',
			targetCount: 2,
			doneCount: 0,
			bonusPoints: 15,
			endsAt: '2026-03-10T14:00:00.000Z',
			won: false
		});
		expect(await readQuest(sam.client)).toEqual(await readQuest(alex.client));
		expect(await readSlotDays(id)).toEqual([]);
	});

	it('is woken up by the scheduled handler of the Worker', async () => {
		const { id, alex } = await openHousehold();
		await addTwoTasks(alex.client);
		await planSlot(id, { startsAt: new Date() });

		await worker.scheduled(createScheduledController(), env);

		expect(await readQuest(alex.client)).not.toBeNull();
	});

	it('starts once when two runs overlap', async () => {
		const { id, alex } = await openHousehold();
		await setSchedule(id, { questsDrawnUntil: SUNDAY });
		await addTwoTasks(alex.client);
		await planSlot(id, { startsAt: new Date() });

		await Promise.all([wakeUp(), wakeUp()]);

		expect(await db.$count(quests, eq(quests.householdId, id))).toBe(1);
	});

	it('waits for another day when fewer than two tasks are left', async () => {
		const { id, alex } = await openHousehold();
		await setSchedule(id, { questsDrawnUntil: SUNDAY });
		await addTask(alex.client);
		await addTask(alex.client, { title: 'Demain', startOn: '2026-03-11' });
		await planSlot(id, { startsAt: new Date() });
		await planSlot(id, { day: '2026-03-11' });

		await wakeUp();

		expect(await readQuest(alex.client)).toBeNull();
		expect(await readSlotDays(id)).toEqual(['2026-03-11', '2026-03-12']);
	});

	it('ignores paused and deleted tasks', async () => {
		const { id, alex } = await openHousehold();
		await setSchedule(id, { questsDrawnUntil: SUNDAY });
		await addTask(alex.client);
		await setActive(alex.client, await addTask(alex.client, { title: 'En pause' }), false);
		const deleted = await addTask(alex.client, { title: 'Supprimée' });
		await alex.client.api.tasks[':id'].$delete({ param: { id: deleted } });
		await planSlot(id, { startsAt: new Date() });

		await wakeUp();

		expect(await readQuest(alex.client)).toBeNull();
	});

	it('leaves the quest another household planned for the same day', async () => {
		const [a, b] = [await openHousehold(), await openHousehold()];
		for (const { id } of [a, b]) await setSchedule(id, { questsDrawnUntil: SUNDAY });
		await addTwoTasks(a.alex.client);
		await planSlot(a.id, { startsAt: new Date() });
		await planSlot(b.id);

		await wakeUp();

		expect(await readQuest(a.alex.client)).not.toBeNull();
		expect(await readSlotDays(b.id)).toEqual(['2026-03-10']);
		expect(await readQuest(b.alex.client)).toBeNull();
	});

	it('waits for another day when the evening is almost over', async () => {
		const { id, alex } = await openHousehold();
		await setSchedule(id, { questsDrawnUntil: SUNDAY });
		await addTwoTasks(alex.client);
		await planSlot(id, { startsAt: new Date(), endsBy: new Date(Date.now() + HOUR_MS - 1) });

		await wakeUp();

		expect(await readQuest(alex.client)).toBeNull();
		expect((await readSlots(id)).map(({ startsAt }) => startsAt.toISOString())).toEqual(['2026-03-11T16:30:00.000Z']);
	});

	it('gives up at the end of the week', async () => {
		vi.setSystemTime(new Date('2026-03-15T15:00:00Z'));
		const { id } = await openHousehold();
		await setSchedule(id, { questsDrawnUntil: SUNDAY });
		await planSlot(id, { day: SUNDAY, startsAt: new Date() });

		await wakeUp();

		expect(await readSlotDays(id)).toEqual([]);
	});

	it('asks everyone for a task only when several members can tick one', async () => {
		const lastChoice = () => 0.99;
		const couple = await openHousehold();
		const alone = await openHousehold();
		await db.update(members).set({ userId: null }).where(eq(members.id, alone.sam.id));
		for (const { id, alex } of [couple, alone]) {
			await setSchedule(id, { questsDrawnUntil: SUNDAY });
			await addTwoTasks(alex.client);
			await planSlot(id, { startsAt: new Date() });
		}

		await wakeUp(lastChoice);

		expect(await readQuest(couple.alex.client)).toMatchObject({ title: 'À nous deux', goal: 'Une tâche chacun' });
		expect(await readQuest(alone.alex.client)).toMatchObject({ title: 'Sprint maison', goal: '2 tâches' });
	});
});
