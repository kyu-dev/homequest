import { error, redirect } from '@sveltejs/kit';
import { desc, eq, sql } from 'drizzle-orm';
import { addDays, todayIn } from '#lib/dates.ts';
import { getDb } from './db';
import { households, taskCompletions, type Household, type Member } from './db/schema';

export function requireHousehold(locals: App.Locals): Household {
	if (!locals.household) redirect(303, '/welcome');
	return locals.household;
}

export function requireMember(locals: App.Locals): { household: Household; member: Member } {
	const household = requireHousehold(locals);
	if (!locals.member) redirect(303, '/welcome/profile');
	return { household, member: locals.member };
}

export function assertFound<T>(value: T | undefined): T {
	if (!value) error(404, { message: 'Introuvable' });
	return value;
}

export function householdToday(household: Household): string {
	return todayIn(household.timezone);
}

export function effectiveStreak(household: Household, today: string): number {
	if (!household.lastActivityDate) return 0;
	return household.lastActivityDate >= addDays(today, -1) ? household.streakCount : 0;
}

export function addPoints(householdId: string, delta: number) {
	return getDb()
		.update(households)
		.set({ pointsBalance: sql`max(0, ${households.pointsBalance} + ${delta})` })
		.where(eq(households.id, householdId));
}

export async function recomputeStreak(householdId: string) {
	const db = getDb();
	const rows = await db
		.selectDistinct({ day: taskCompletions.completedOn })
		.from(taskCompletions)
		.where(eq(taskCompletions.householdId, householdId))
		.orderBy(desc(taskCompletions.completedOn))
		.limit(400);

	let streak = 0;
	let expected = rows[0]?.day;
	for (const { day } of rows) {
		if (day !== expected) break;
		streak++;
		expected = addDays(day, -1);
	}

	await db
		.update(households)
		.set({ streakCount: streak, lastActivityDate: rows[0]?.day ?? null })
		.where(eq(households.id, householdId));
}
