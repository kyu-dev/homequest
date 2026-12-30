import { and, eq, exists, gte } from 'drizzle-orm';
import type { QuestInput } from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { changePotBalance } from '../../lib/db/pot.ts';
import { quests } from '../../lib/db/schema.ts';

const questNotFound = () => new HTTPException(404, { message: 'Quête introuvable.' });

const householdQuest = (householdId: string, questId: string) =>
	and(eq(quests.id, questId), eq(quests.householdId, householdId));

export async function createQuest(db: Db, householdId: string, input: QuestInput) {
	const id = crypto.randomUUID();
	await db.insert(quests).values({ ...input, id, householdId });
	return { id };
}

export async function advanceQuest(db: Db, householdId: string, questId: string, seenCount: number) {
	const quest = await db.query.quests.findFirst({ where: householdQuest(householdId, questId) });
	if (!quest) throw questNotFound();
	if (seenCount >= quest.targetCount) throw new HTTPException(409, { message: 'Cette quête est déjà terminée.' });

	const stillActive = and(eq(quests.id, quest.id), eq(quests.status, 'active'));
	const countStillSeen = and(stillActive, eq(quests.currentCount, seenCount));
	const targetReached = and(stillActive, gte(quests.currentCount, quests.targetCount));
	const bonusEarned = exists(db.select({ id: quests.id }).from(quests).where(targetReached));

	const [advanced, , completed] = await db.batch([
		db
			.update(quests)
			.set({ currentCount: seenCount + 1 })
			.where(countStillSeen)
			.returning({ id: quests.id }),
		changePotBalance(db, householdId, quest.bonusPoints, bonusEarned),
		db
			.update(quests)
			.set({ status: 'completed', completedAt: new Date() })
			.where(targetReached)
			.returning({ id: quests.id })
	]);

	const { title, icon, bonusPoints } = quest;
	return {
		advanced: advanced.length > 0,
		completed: completed.length > 0 ? { title, icon, points: bonusPoints } : null
	};
}

export async function deleteQuest(db: Db, householdId: string, questId: string) {
	const deleted = await db.delete(quests).where(householdQuest(householdId, questId)).returning({ id: quests.id });
	if (deleted.length === 0) throw questNotFound();
}
