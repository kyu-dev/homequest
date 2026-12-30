import { asc, eq } from 'drizzle-orm';
import type { Random } from '@homequest/domain';
import { runQuestClock } from '../src/features/quests/clock.ts';
import { households, quests, questSlots } from '../src/lib/db/schema.ts';
import { db, type Client } from './household.ts';
import { HOUR_MS, readDay } from './tasks.ts';

export const wakeUp = (random: Random = () => 0) => runQuestClock(db, { now: new Date(), random });

export const readQuest = async (client: Client) => (await readDay(client)).quest;

export async function startQuest(householdId: string, changes: Partial<typeof quests.$inferInsert> = {}) {
	const id = crypto.randomUUID();
	await db.insert(quests).values({
		id,
		householdId,
		kind: 'count',
		title: 'Coup de feu',
		icon: 'trophy',
		targetCount: 2,
		bonusPoints: 15,
		endsAt: new Date(Date.now() + 2 * HOUR_MS),
		...changes
	});
	return id;
}

export async function planSlot(householdId: string, changes: Partial<typeof questSlots.$inferInsert> = {}) {
	await db.insert(questSlots).values({
		householdId,
		day: '2026-03-10',
		startsAt: new Date(Date.now() + HOUR_MS),
		endsBy: new Date(Date.now() + 5 * HOUR_MS),
		...changes
	});
}

export const readSlots = (householdId: string) =>
	db.select().from(questSlots).where(eq(questSlots.householdId, householdId)).orderBy(asc(questSlots.day));

export const readSlotDays = async (householdId: string) => (await readSlots(householdId)).map(({ day }) => day);

export const setSchedule = (householdId: string, schedule: Partial<typeof households.$inferInsert>) =>
	db.update(households).set(schedule).where(eq(households.id, householdId));
