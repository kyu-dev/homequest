import { and, desc, eq, exists, gt, isNotNull, sql } from 'drizzle-orm';
import type { Db } from './index.ts';
import { changePotBalance } from './pot.ts';
import { quests, taskCompletions } from './schema.ts';

const progressWithout = (completionId: string | null) => sql<number>`(
	select case ${quests}.kind
		when 'everyone' then count(distinct counted.member_id)
		else count(distinct counted.task_id)
	end
	from ${taskCompletions} as counted
	where counted.quest_id = ${quests}.id and counted.id is not ${completionId}
)`;

const progress = progressWithout(null);

export async function findOpenQuest(db: Db, householdId: string, now: Date) {
	const [row] = await db
		.select({
			id: quests.id,
			kind: quests.kind,
			title: quests.title,
			icon: quests.icon,
			room: quests.room,
			targetCount: quests.targetCount,
			doneCount: progress,
			bonusPoints: quests.bonusPoints,
			status: quests.status,
			startedAt: quests.createdAt,
			endsAt: quests.endsAt
		})
		.from(quests)
		.where(and(eq(quests.householdId, householdId), isNotNull(quests.kind), gt(quests.endsAt, now)))
		.orderBy(desc(quests.createdAt))
		.limit(1);
	if (!row?.kind || !row.endsAt) return null;
	return { ...row, kind: row.kind, endsAt: row.endsAt };
}

export function winQuest(db: Db, householdId: string, questId: string | null, now: Date) {
	const reached = and(
		sql`${quests}.id is ${questId}`,
		eq(quests.status, 'active'),
		sql`${progress} >= ${quests}.target_count`
	);
	const bonus = sql`(select ${quests}.bonus_points from ${quests} where ${reached})`;
	return {
		creditBonus: changePotBalance(
			db,
			householdId,
			bonus,
			exists(db.select({ id: quests.id }).from(quests).where(reached))
		),
		markWon: db
			.update(quests)
			.set({ status: 'completed', completedAt: now })
			.where(reached)
			.returning({ title: quests.title, icon: quests.icon, points: quests.bonusPoints })
	};
}

const lostWithout = (questId: string | null, completionId: string) =>
	and(
		sql`${quests}.id is ${questId}`,
		eq(quests.status, 'completed'),
		sql`${progressWithout(completionId)} < ${quests}.target_count`
	);

export const bonusLostWithout = (questId: string | null, completionId: string) =>
	sql<number>`coalesce((select ${quests}.bonus_points from ${quests} where ${lostWithout(questId, completionId)}), 0)`;

export const reopenQuestWithout = (db: Db, questId: string | null, completionId: string) =>
	db.update(quests).set({ status: 'active', completedAt: null }).where(lostWithout(questId, completionId));
