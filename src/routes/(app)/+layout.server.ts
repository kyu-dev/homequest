import { asc, eq } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import { members } from '#lib/server/db/schema.ts';
import { effectiveStreak, householdToday, requireMember } from '#lib/server/household.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const { household, member } = requireMember(locals);
	const today = householdToday(household);
	const householdMembers = await getDb()
		.select()
		.from(members)
		.where(eq(members.householdId, household.id))
		.orderBy(asc(members.createdAt));

	return {
		household: {
			name: household.name,
			timezone: household.timezone,
			pointsBalance: household.pointsBalance,
			streak: effectiveStreak(household, today)
		},
		today,
		member,
		members: householdMembers
	};
};
