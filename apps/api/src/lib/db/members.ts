import { asc, eq } from 'drizzle-orm';
import type { Db } from './index.ts';
import { members } from './schema.ts';

export function listMembers(db: Db, householdId: string) {
	return db
		.select({ id: members.id, name: members.name })
		.from(members)
		.where(eq(members.householdId, householdId))
		.orderBy(asc(members.createdAt), asc(members.id));
}
