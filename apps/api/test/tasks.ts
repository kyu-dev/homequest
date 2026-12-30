import { afterEach, beforeEach, expect, vi } from 'vitest';
import type { TaskInput } from '@homequest/domain';
import { dishes, type Client } from './household.ts';

export const TUESDAY_NOON = new Date('2026-03-10T11:00:00Z');
export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

export function freezeClock() {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['Date'], now: TUESDAY_NOON });
	});
	afterEach(() => {
		vi.useRealTimers();
	});
}

export const wait = (ms: number) => vi.setSystemTime(Date.now() + ms);

export async function addTask(client: Client, changes: Partial<TaskInput> = {}) {
	const response = await client.api.tasks.$post({ json: { ...dishes, ...changes } });
	expect(response.status).toBe(201);
	return (await response.json()).id;
}

export const readTask = async (client: Client, id: string) =>
	(await (await client.api.tasks[':id'].$get({ param: { id } })).json()).task;

export const readDay = async (client: Client) => (await client.api.tasks.today.$get()).json();

export const readStreak = async (client: Client) => (await (await client.api.household.$get()).json()).household.streak;

export const complete = (client: Client, id: string, lastCompletionId: string | null = null) =>
	client.api.tasks[':id'].complete.$post({ param: { id }, json: { lastCompletionId } });

export const undo = (client: Client, id: string) => client.api.tasks.completions[':id'].$delete({ param: { id } });

export const skip = (client: Client, id: string, seenDueOn = '2026-03-10', lastCompletionId: string | null = null) =>
	client.api.tasks[':id'].skip.$post({ param: { id }, json: { seenDueOn, lastCompletionId } });

export const unskip = (client: Client, id: string) => client.api.tasks[':id'].skip.$delete({ param: { id } });

export const setShared = (client: Client, id: string, shared: boolean) =>
	client.api.tasks[':id'].shared.$put({ param: { id }, json: { shared } });

export const setActive = (client: Client, id: string, active: boolean) =>
	client.api.tasks[':id'].active.$put({ param: { id }, json: { active } });

export async function skipNow(client: Client, id: string) {
	const day = await readDay(client);
	const task = [...day.overdue, ...day.dueToday, ...day.soon].find((card) => card.id === id);
	return skip(client, id, task?.nextDueOn, task?.lastCompletionId ?? null);
}

export async function addReward(client: Client, costPoints: number) {
	const response = await client.api.rewards.$post({ json: { title: 'Café', icon: 'coffee', costPoints } });
	expect(response.status).toBe(201);
	return (await response.json()).id;
}

export const redeem = (client: Client, id: string, lastRedemptionId: string | null = null) =>
	client.api.rewards[':id'].redeem.$post({ param: { id }, json: { lastRedemptionId } });
