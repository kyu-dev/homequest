import { and, count, eq, isNotNull, isNull, lte, ne } from 'drizzle-orm';
import {
	dayIn,
	drawQuest,
	postponeQuestSlot,
	questBonus,
	questEnd,
	type QuestDraft,
	type Random
} from '@homequest/domain';
import type { Db } from '../../lib/db/index.ts';
import { households, members, quests, questSlots, tasks, type Household } from '../../lib/db/schema.ts';
import { drawWeek, toSlotRow } from './schedule.ts';

type SlotRow = typeof questSlots.$inferSelect;
type Tick = { now: Date; random: Random };

export async function runQuestClock(db: Db, tick: Tick) {
	await drawNewWeeks(db, tick);
	await openDueSlots(db, tick);
}

async function forEachHousehold<T>(items: T[], run: (item: T) => Promise<unknown>) {
	for (const item of items) await run(item).catch((error: unknown) => console.error(error));
}

async function drawNewWeeks(db: Db, { now, random }: Tick) {
	const candidates = await db.select().from(households).where(ne(households.questPace, 'off'));
	await forEachHousehold(candidates, async (household) => {
		const today = dayIn(household.timezone, now);
		if (household.questsDrawnUntil && household.questsDrawnUntil >= today) return;
		await drawWeek(db, household, today, random);
	});
}

async function openDueSlots(db: Db, tick: Tick) {
	const due = await db
		.select({ slot: questSlots, household: households })
		.from(questSlots)
		.innerJoin(households, eq(households.id, questSlots.householdId))
		.where(lte(questSlots.startsAt, tick.now));
	await forEachHousehold(due, ({ slot, household }) => openSlot(db, household, slot, tick));
}

async function openSlot(db: Db, household: Household, slot: SlotRow, { now, random }: Tick) {
	const today = dayIn(household.timezone, now);
	const [tasksLeft, memberCount] = await Promise.all([
		readTasksLeft(db, household.id, today),
		countAccounts(db, household.id)
	]);
	const draft = drawQuest({ tasksLeft, today, memberCount, random });
	const endsAt =
		draft && questEnd({ now: now.getTime(), endsBy: slot.endsBy.getTime(), targetCount: draft.targetCount });
	const claimed = await db.delete(questSlots).where(isSlot(slot)).returning({ day: questSlots.day });
	if (claimed.length === 0) return;

	if (draft && endsAt) await db.insert(quests).values(toQuestRow(household.id, draft, now, endsAt));
	else await postpone(db, household, slot, today, random);
}

const isSlot = ({ householdId, day }: SlotRow) => and(eq(questSlots.householdId, householdId), eq(questSlots.day, day));

const toQuestRow = (householdId: string, draft: QuestDraft, now: Date, endsAt: number) => ({
	...draft,
	householdId,
	bonusPoints: questBonus(draft.targetCount),
	createdAt: now,
	endsAt: new Date(endsAt)
});

function readTasksLeft(db: Db, householdId: string, today: string) {
	return db
		.select({ room: tasks.room, nextDueOn: tasks.nextDueOn })
		.from(tasks)
		.where(
			and(
				eq(tasks.householdId, householdId),
				eq(tasks.active, true),
				isNull(tasks.deletedAt),
				lte(tasks.nextDueOn, today)
			)
		);
}

async function countAccounts(db: Db, householdId: string): Promise<number> {
	const [row] = await db
		.select({ accounts: count() })
		.from(members)
		.where(and(eq(members.householdId, householdId), isNotNull(members.userId)));
	return row?.accounts ?? 0;
}

async function postpone(db: Db, household: Household, slot: SlotRow, today: string, random: Random) {
	const planned = await db
		.select({ day: questSlots.day })
		.from(questSlots)
		.where(eq(questSlots.householdId, household.id));
	const laterSlot = postponeQuestSlot({
		slotDay: slot.day,
		today,
		takenDays: planned.map(({ day }) => day),
		timezone: household.timezone,
		random
	});
	if (laterSlot) await db.insert(questSlots).values(toSlotRow(household.id, laterSlot)).onConflictDoNothing();
}
