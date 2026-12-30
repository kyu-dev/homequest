import { env } from 'cloudflare:workers';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { db, openHousehold } from '../../../test/household.ts';
import effortMigration from '../../../migrations/0005_effort_levels.sql?raw';
import { households, taskCompletions, tasks } from './schema.ts';

const LEGACY_POINTS = [-3, 0, 1, 4, 5, 7, 8, 10, 14, 15, 16, 20, 24, 25, 26, 30, 31, 99, 100, 150];
const SNAPPED_POINTS = [5, 5, 5, 5, 5, 5, 10, 10, 10, 20, 20, 20, 20, 30, 30, 30, 30, 30, 30, 30];

async function seedLegacyTasks(householdId: string, points: number[]) {
	const ids: string[] = [];
	for (const value of points) {
		const id = crypto.randomUUID();
		ids.push(id);
		await db.insert(tasks).values({
			id,
			householdId,
			title: `Tâche ${value}`,
			room: 'Cuisine',
			icon: 'broom',
			points: value,
			recurrenceType: 'once',
			nextDueOn: '2026-03-10'
		});
	}
	return ids;
}

async function readPoints(householdId: string) {
	const rows = await db
		.select({ id: tasks.id, points: tasks.points })
		.from(tasks)
		.where(eq(tasks.householdId, householdId));
	return new Map(rows.map(({ id, points }) => [id, points]));
}

describe('effort levels migration', () => {
	it('snaps every stored task to the nearest level, ties up, and touches nothing else', async () => {
		const { id: householdId, alex } = await openHousehold({ points: 42 });
		const ids = await seedLegacyTasks(householdId, LEGACY_POINTS);
		const taskId = ids[0];
		if (!taskId) throw new Error('The seed created no task');
		const completionId = crypto.randomUUID();
		await db.insert(taskCompletions).values({
			id: completionId,
			householdId,
			taskId,
			memberId: alex.id,
			pointsAwarded: 15,
			completedOn: '2026-03-09',
			previousDueOn: '2026-03-09',
			completedAt: new Date('2026-03-09T10:00:00Z')
		});

		await env.DB.prepare(effortMigration).run();

		const points = await readPoints(householdId);
		ids.forEach((id, index) => expect(points.get(id)).toBe(SNAPPED_POINTS[index]));

		const completion = await db.query.taskCompletions.findFirst({
			where: eq(taskCompletions.id, completionId)
		});
		expect(completion?.pointsAwarded).toBe(15);
		const household = await db.query.households.findFirst({ where: eq(households.id, householdId) });
		expect(household?.pointsBalance).toBe(42);
	});

	it('leaves level points unchanged when run again', async () => {
		const { id: householdId } = await openHousehold();
		const ids = await seedLegacyTasks(householdId, [5, 10, 20, 30]);

		await env.DB.prepare(effortMigration).run();
		await env.DB.prepare(effortMigration).run();

		const points = await readPoints(householdId);
		ids.forEach((id, index) => expect(points.get(id)).toBe([5, 10, 20, 30][index]));
	});
});
