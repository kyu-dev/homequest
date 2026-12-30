import { and, asc, eq, gt } from 'drizzle-orm';
import type { Boost } from '@homequest/domain';
import type { Db } from './index.ts';
import { boosts } from './schema.ts';

export async function listActiveBoosts(db: Db, householdId: string, now: number): Promise<Boost[]> {
	const rows = await db
		.select()
		.from(boosts)
		.where(and(eq(boosts.householdId, householdId), gt(boosts.endsAt, new Date(now))))
		.orderBy(asc(boosts.endsAt));
	return rows.map(({ id, title, icon, multiplier, room, endsAt }) => ({
		id,
		title,
		icon,
		multiplier,
		room,
		endsAt: endsAt.getTime()
	}));
}
