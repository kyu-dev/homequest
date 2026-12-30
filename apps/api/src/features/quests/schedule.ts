import { and, eq, gte } from 'drizzle-orm';
import {
	addDays,
	drawQuestSlots,
	endOfWeek,
	todayIn,
	type QuestPace,
	type QuestSlot,
	type Random
} from '@homequest/domain';
import type { Db } from '../../lib/db/index.ts';
import { households, questSlots, type Household } from '../../lib/db/schema.ts';

export const toSlotRow = (householdId: string, { day, startsAt, endsBy }: QuestSlot) => ({
	householdId,
	day,
	startsAt: new Date(startsAt),
	endsBy: new Date(endsBy)
});

export async function drawWeek(db: Db, household: Household, from: string, random: Random) {
	const slots = drawQuestSlots({ pace: household.questPace, from, timezone: household.timezone, random });
	const markDrawn = db
		.update(households)
		.set({ questsDrawnUntil: endOfWeek(from) })
		.where(eq(households.id, household.id));
	if (slots.length === 0) return markDrawn;

	const rows = slots.map((slot) => toSlotRow(household.id, slot));
	return db.batch([markDrawn, db.insert(questSlots).values(rows).onConflictDoNothing()]);
}

export async function changeQuestPace(db: Db, household: Household, pace: QuestPace, random: Random) {
	if (pace === household.questPace) return;
	const today = todayIn(household.timezone);
	const tomorrow = addDays(today, 1);
	const firstClearedDay = pace === 'off' ? today : tomorrow;
	await db.batch([
		db.update(households).set({ questPace: pace }).where(eq(households.id, household.id)),
		db.delete(questSlots).where(and(eq(questSlots.householdId, household.id), gte(questSlots.day, firstClearedDay)))
	]);
	await drawWeek(db, { ...household, questPace: pace }, tomorrow, random);
}
