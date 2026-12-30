import { and, eq, exists, gte } from 'drizzle-orm';
import type { QuestInput } from '@homequest/domain';
import { HTTPException } from 'hono/http-exception';
import type { Db } from '../../lib/db/index.ts';
import { addPoints } from '../../lib/db/pot.ts';
import { quests } from '../../lib/db/schema.ts';

export async function createQuest(db: Db, householdId: string, input: QuestInput) {
	const id = crypto.randomUUID();
	await db.insert(quests).values({ ...input, id, householdId });
	return { id };
}

export async function advanceQuest(db: Db, householdId: string, questId: string, seenCount: number) {
	const quest = await db.query.quests.findFirst({
		where: and(eq(quests.id, questId), eq(quests.householdId, householdId))
	});
	if (!quest) throw new HTTPException(404, { message: 'Quête introuvable.' });
	if (seenCount >= quest.targetCount) throw new HTTPException(409, { message: 'Cette quête est déjà terminée.' });

	const active = and(eq(quests.id, quest.id), eq(quests.status, 'active'));
	const reached = and(active, gte(quests.currentCount, quests.targetCount));
	const [advanced, , completed] = await db.batch([
		db
			.update(quests)
			.set({ currentCount: seenCount + 1 })
			.where(and(active, eq(quests.currentCount, seenCount)))
			.returning({ id: quests.id }),
		addPoints(db, householdId, quest.bonusPoints, exists(db.select({ id: quests.id }).from(quests).where(reached))),
		db.update(quests).set({ status: 'completed', completedAt: new Date() }).where(reached).returning({ id: quests.id })
	]);

	const { title, icon, bonusPoints } = quest;
	return {
		advanced: advanced.length > 0,
		completed: completed.length > 0 ? { title, icon, points: bonusPoints } : null
	};
}

export async function deleteQuest(db: Db, householdId: string, questId: string) {
	const deleted = await db
		.delete(quests)
		.where(and(eq(quests.id, questId), eq(quests.householdId, householdId)))
		.returning({ id: quests.id });
	if (deleted.length === 0) throw new HTTPException(404, { message: 'Quête introuvable.' });
}
