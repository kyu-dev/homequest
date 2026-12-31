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

function weekStatements(db: Db, household: Household, from: string, random: Random) {
	const slots = drawQuestSlots({ pace: household.questPace, from, timezone: household.timezone, random });
	return [
		db
			.update(households)
			.set({ questsDrawnUntil: endOfWeek(from) })
			.where(eq(households.id, household.id)),
		...slots.map((slot) => db.insert(questSlots).values(toSlotRow(household.id, slot)).onConflictDoNothing())
	] as const;
}

export async function drawWeek(db: Db, household: Household, from: string, random: Random) {
	await db.batch(weekStatements(db, household, from, random));
}

export async function changeQuestPace(db: Db, household: Household, pace: QuestPace, random: Random) {
	if (pace === household.questPace) return;
	const today = todayIn(household.timezone);
	const tomorrow = addDays(today, 1);
	const firstClearedDay = pace === 'off' ? today : tomorrow;
	await db.batch([
		db.update(households).set({ questPace: pace }).where(eq(households.id, household.id)),
		db.delete(questSlots).where(and(eq(questSlots.householdId, household.id), gte(questSlots.day, firstClearedDay))),
		...weekStatements(db, { ...household, questPace: pace }, tomorrow, random)
	]);
}
