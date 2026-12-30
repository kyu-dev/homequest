import { ROOM_ICONS } from './catalog.ts';
import type { ObjectName } from './icons.ts';
import { pickOne, randomIndex, type Random } from './random.ts';

export const questKinds = ['count', 'room', 'everyone', 'late'] as const;
export type QuestKind = (typeof questKinds)[number];

export type QuestDraft = {
	kind: QuestKind;
	title: string;
	icon: ObjectName;
	room: string | null;
	targetCount: number;
};

type TaskLeft = { room: string; nextDueOn: string };

const MINUTE_MS = 60_000;
const SHORTEST_QUEST_MS = 60 * MINUTE_MS;
const FEWEST_TASKS = 2;
const MOST_TASKS = 4;
const CATCH_ALL_ROOM = 'Autre';
const COUNT_TITLES = ['Coup de feu', 'Course contre la montre', 'Sprint maison'];

function drawCountQuest(tasks: TaskLeft[], random: Random): QuestDraft {
	const targetCount = FEWEST_TASKS + randomIndex(Math.min(tasks.length, MOST_TASKS) - FEWEST_TASKS + 1, random);
	return { kind: 'count', title: pickOne(COUNT_TITLES, random), icon: 'trophy', room: null, targetCount };
}

function drawRoomQuest(tasks: TaskLeft[], random: Random): QuestDraft | null {
	const tasksPerRoom = new Map<string, number>();
	for (const { room } of tasks) tasksPerRoom.set(room, (tasksPerRoom.get(room) ?? 0) + 1);
	const drafts = [...tasksPerRoom].flatMap(([room, targetCount]): QuestDraft[] => {
		const icon = ROOM_ICONS[room];
		if (!icon || room === CATCH_ALL_ROOM || targetCount < FEWEST_TASKS || targetCount > MOST_TASKS) return [];
		return [{ kind: 'room', title: `Opération ${room.toLowerCase()}`, icon, room, targetCount }];
	});
	return drafts.length > 0 ? pickOne(drafts, random) : null;
}

function everyoneQuest(tasks: TaskLeft[], memberCount: number): QuestDraft | null {
	if (memberCount < 2 || memberCount > tasks.length) return null;
	const title = memberCount === 2 ? 'À nous deux' : 'Tous ensemble';
	return { kind: 'everyone', title, icon: 'heart', room: null, targetCount: memberCount };
}

function lateQuest(tasks: TaskLeft[], today: string): QuestDraft | null {
	const lateCount = tasks.filter((task) => task.nextDueOn < today).length;
	if (lateCount === 0) return null;
	const targetCount = Math.min(lateCount, MOST_TASKS);
	return { kind: 'late', title: 'On rattrape le retard', icon: 'calendar', room: null, targetCount };
}

export function drawQuest({
	tasksLeft,
	today,
	memberCount,
	random
}: {
	tasksLeft: TaskLeft[];
	today: string;
	memberCount: number;
	random: Random;
}): QuestDraft | null {
	if (tasksLeft.length < FEWEST_TASKS) return null;
	const drafts = [
		drawCountQuest(tasksLeft, random),
		drawRoomQuest(tasksLeft, random),
		everyoneQuest(tasksLeft, memberCount),
		lateQuest(tasksLeft, today)
	].filter((draft) => draft !== null);
	return pickOne(drafts, random);
}

export function questBonus(targetCount: number): number {
	return 5 + 5 * targetCount;
}

export function questEnd({
	now,
	endsBy,
	targetCount
}: {
	now: number;
	endsBy: number;
	targetCount: number;
}): number | null {
	if (endsBy - now < SHORTEST_QUEST_MS) return null;
	const wholeMinute = Math.floor(now / MINUTE_MS) * MINUTE_MS;
	const duration = (60 + 30 * Math.min(targetCount, MOST_TASKS)) * MINUTE_MS;
	return Math.min(wholeMinute + duration, endsBy);
}

export function countsForQuest(
	quest: { kind: QuestKind; room: string | null; startedAt: Date },
	task: TaskLeft & { createdAt: Date },
	today: string
): boolean {
	if (task.createdAt > quest.startedAt || task.nextDueOn > today) return false;
	if (quest.kind === 'late' && task.nextDueOn === today) return false;
	return quest.room === null || quest.room === task.room;
}

export function describeQuestGoal({
	kind,
	room,
	targetCount
}: {
	kind: QuestKind;
	room: string | null;
	targetCount: number;
}): string {
	switch (kind) {
		case 'count':
			return `${targetCount} tâches`;
		case 'room':
			return `${room} : les ${targetCount} tâches`;
		case 'everyone':
			return 'Une tâche chacun';
		case 'late':
			return targetCount === 1 ? 'Une tâche en retard' : `${targetCount} tâches en retard`;
	}
}
