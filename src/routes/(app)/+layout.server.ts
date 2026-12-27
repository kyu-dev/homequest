import { asc, eq, sql } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import { members, passkeys } from '#lib/server/db/schema.ts';
import { effectiveStreak, householdToday, requireMember } from '#lib/server/household.ts';
import { listDevicesToReview } from '#lib/server/passkeys.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const { household, member } = requireMember(locals);
	const today = householdToday(household);
	const [householdMembers, devicesToReview] = await Promise.all([
		getDb()
			.select({
				id: members.id,
				name: members.name,
				mascot: members.mascot,
				color: members.color,
				hasPasskey: sql<number>`count(${passkeys.id})`.mapWith(Boolean)
			})
			.from(members)
			.leftJoin(passkeys, eq(passkeys.memberId, members.id))
			.where(eq(members.householdId, household.id))
			.groupBy(members.id)
			.orderBy(asc(members.createdAt)),
		listDevicesToReview(member.id, locals.passkeyId)
	]);

	return {
		household: {
			name: household.name,
			timezone: household.timezone,
			pointsBalance: household.pointsBalance,
			streak: effectiveStreak(household, today),
			hasPassphrase: household.passphraseHash !== ''
		},
		today,
		member,
		members: householdMembers,
		isProtected: locals.passkeyId !== null,
		devicesToReview
	};
};
