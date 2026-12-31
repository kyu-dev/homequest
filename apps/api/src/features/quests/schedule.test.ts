import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import type { QuestPace } from '@homequest/domain';
import { connect, db, openHousehold, type Client } from '../../../test/household.ts';
import { planSlot, readQuest, readSlotDays, readSlots, startQuest } from '../../../test/quests.ts';
import { freezeClock } from '../../../test/tasks.ts';
import { households } from '../../lib/db/schema.ts';

freezeClock();

const TODAY = '2026-03-10';
const TOMORROW = '2026-03-11';

const setPace = (client: Client, pace: QuestPace) => client.api.quests.pace.$put({ json: { pace } });
const readPace = async (client: Client) => (await (await client.api.household.$get()).json()).household.questPace;

describe('the pace of the quests', () => {
	it('is normal until the household chooses, then the same for every member', async () => {
		const { alex, sam } = await openHousehold();
		expect(await readPace(alex.client)).toBe('normal');

		expect((await setPace(alex.client, 'calm')).status).toBe(200);

		expect(await readPace(sam.client)).toBe('calm');
	});

	it('redraws the week from tomorrow and keeps the quest of today', async () => {
		const { id, alex } = await openHousehold();
		await planSlot(id);
		await planSlot(id, { day: TOMORROW });

		await setPace(alex.client, 'full');

		expect(await readSlotDays(id)).toEqual([TODAY, TOMORROW, '2026-03-12', '2026-03-13', '2026-03-14', '2026-03-15']);
	});

	it('draws the next week when it changes on a Sunday', async () => {
		vi.setSystemTime(new Date('2026-03-15T11:00:00Z'));
		const { id, alex } = await openHousehold();

		await setPace(alex.client, 'full');

		const days = await readSlotDays(id);
		expect([days.length, days[0], days.at(-1)]).toEqual([7, '2026-03-16', '2026-03-22']);
		const household = await db.query.households.findFirst({ where: eq(households.id, id) });
		expect(household?.questsDrawnUntil).toBe('2026-03-22');
	});

	it('cancels the quest of today too when the household wants none, but not the one in progress', async () => {
		const { id, alex } = await openHousehold();
		await planSlot(id);
		await startQuest(id);

		await setPace(alex.client, 'off');

		expect(await readSlotDays(id)).toEqual([]);
		expect(await readQuest(alex.client)).not.toBeNull();
	});

	it('plans the week of the last choice when two changes overlap', async () => {
		const questsLeft = { off: 0, full: 5 };
		const { id, alex, sam } = await openHousehold();

		await Promise.all([setPace(alex.client, 'full'), setPace(sam.client, 'off')]);

		const pace = (await readPace(alex.client)) as keyof typeof questsLeft;
		expect(await readSlotDays(id)).toHaveLength(questsLeft[pace]);
	});

	it('does not redraw when the pace stays the same', async () => {
		const { id, alex } = await openHousehold();
		await planSlot(id, { day: TOMORROW });
		const planned = await readSlots(id);

		await setPace(alex.client, 'normal');

		expect(await readSlots(id)).toEqual(planned);
	});

	it('refuses an unknown pace', async () => {
		const { alex } = await openHousehold();

		const response = await setPace(alex.client, 'hourly' as QuestPace);

		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({ error: 'Choisis un rythme de quêtes.' });
	});

	it('never changes another household, nor without a session', async () => {
		const a = await openHousehold();
		const b = await openHousehold();
		await planSlot(a.id, { day: TOMORROW });

		await setPace(b.alex.client, 'off');

		expect(await readPace(a.alex.client)).toBe('normal');
		expect(await readSlotDays(a.id)).toEqual([TOMORROW]);
		expect((await setPace(connect(), 'off')).status).toBe(401);
	});
});
