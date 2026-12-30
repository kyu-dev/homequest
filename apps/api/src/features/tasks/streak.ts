import { eq } from 'drizzle-orm';
import { computeStreak } from '@homequest/domain';
import type { Db } from '../../lib/db/index.ts';
import { households, skipDays, taskCompletions } from '../../lib/db/schema.ts';

export async function refreshStreak(db: Db, householdId: string) {
	const [rows, skipped] = await Promise.all([
		db
			.selectDistinct({ day: taskCompletions.completedOn })
			.from(taskCompletions)
			.where(eq(taskCompletions.householdId, householdId)),
		db.select({ day: skipDays.day }).from(skipDays).where(eq(skipDays.householdId, householdId))
	]);
	const { count, lastDay } = computeStreak(
		rows.map(({ day }) => day),
		skipped.map(({ day }) => day)
	);
	await db
		.update(households)
		.set({ streakCount: count, lastActivityDate: lastDay })
		.where(eq(households.id, householdId));
}
