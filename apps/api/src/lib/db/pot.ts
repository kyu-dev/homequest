import { and, eq, sql, type SQL } from 'drizzle-orm';
import type { Db } from './index.ts';
import { households } from './schema.ts';

export function addPoints(db: Db, householdId: string, delta: number | SQL, condition?: SQL) {
	return db
		.update(households)
		.set({ pointsBalance: sql`max(0, ${households.pointsBalance} + ${delta})` })
		.where(and(eq(households.id, householdId), condition));
}
