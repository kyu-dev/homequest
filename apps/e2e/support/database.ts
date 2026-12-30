import type { Page } from '@playwright/test';

const DATABASE_ENDPOINT = '/cdn-cgi/local/explorer/api/d1/database/00000000-0000-0000-0000-00000000e2e0/raw';
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export async function startQuest(page: Page, householdName: string): Promise<void> {
	const now = Date.now();
	const sql = `
		insert into quests (id, household_id, kind, title, icon_emoji, target_count, bonus_points, created_at, ends_at)
		select ?, id, 'count', 'Coup de feu', 'trophy', 2, 15, ?, ? from households where name = ?
	`;
	const params = [crypto.randomUUID(), String(now), String(now + TWO_HOURS_MS), householdName];
	const response = await page.request.post(DATABASE_ENDPOINT, { data: { sql, params } });
	if (!response.ok()) throw new Error(`The quest was not started: ${await response.text()}`);
}
