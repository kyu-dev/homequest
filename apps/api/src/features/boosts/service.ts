import { and, eq } from 'drizzle-orm';
import { MAX_BOOST_MS, type BoostInput } from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { listActiveBoosts } from '../../lib/db/boosts.ts';
import { boosts } from '../../lib/db/schema.ts';

export async function listBoosts(db: Db, householdId: string) {
	const active = await listActiveBoosts(db, householdId, Date.now());
	return active.sort((a, b) => a.endsAt - b.endsAt);
}

export async function createBoost(db: Db, householdId: string, { endsAt, ...input }: BoostInput) {
	const now = Date.now();
	if (endsAt <= now) throw new HTTPException(400, { message: 'Fin : choisis un moment à venir.' });
	if (endsAt > now + MAX_BOOST_MS) throw new HTTPException(400, { message: 'Fin : 7 jours maximum.' });
	const id = crypto.randomUUID();
	await db.insert(boosts).values({ ...input, id, householdId, endsAt: new Date(endsAt) });
	return { id };
}

export async function stopBoost(db: Db, householdId: string, boostId: string) {
	const stopped = await db
		.delete(boosts)
		.where(and(eq(boosts.id, boostId), eq(boosts.householdId, householdId)))
		.returning({ id: boosts.id });
	if (stopped.length === 0) throw new HTTPException(404, { message: 'Bonus introuvable.' });
}
