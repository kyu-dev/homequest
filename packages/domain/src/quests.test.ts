import { describe, expect, it } from 'vitest';
import {
	countsForQuest,
	describeQuestGoal,
	drawQuest,
	questBonus,
	questEnd,
	type QuestDraft,
	type QuestKind
} from './quests.ts';
import { seededRandom } from './random.fixture.ts';

const TODAY = '2026-03-10';
const YESTERDAY = '2026-03-09';
const TOMORROW = '2026-03-11';
const SEEDS = Array.from({ length: 200 }, (_, seed) => seed);
const HOUR_MS = 3_600_000;

const due = (room: string, nextDueOn = TODAY) => ({ room, nextDueOn });

function drawMany(tasksLeft: { room: string; nextDueOn: string }[], memberCount = 2): QuestDraft[] {
	return SEEDS.flatMap((seed) => drawQuest({ tasksLeft, today: TODAY, memberCount, random: seededRandom(seed) }) ?? []);
}

const targets = (drafts: QuestDraft[], kind: QuestKind) => [
	...new Set(drafts.filter((draft) => draft.kind === kind).map(({ targetCount }) => targetCount))
];

describe('choosing a quest', () => {
	it('gives none when fewer than two tasks are left', () => {
		expect(drawMany([])).toEqual([]);
		expect(drawMany([due('Cuisine', YESTERDAY)])).toEqual([]);
	});

	it('varies the four kinds when the day allows them all', () => {
		const drafts = drawMany([due('Cuisine'), due('Cuisine'), due('Salon', YESTERDAY)]);

		expect(new Set(drafts.map(({ kind }) => kind))).toEqual(new Set(['count', 'room', 'everyone', 'late']));
	});

	it('never asks for more tasks than there are left, nor more than four', () => {
		expect(targets(drawMany([due('Cuisine'), due('Salon')]), 'count')).toEqual([2]);
		expect(targets(drawMany([due('Cuisine'), due('Salon'), due('Linge')]), 'count').sort()).toEqual([2, 3]);
		expect(targets(drawMany(Array.from({ length: 9 }, () => due('Autre'))), 'count').sort()).toEqual([2, 3, 4]);
	});

	it('asks for a whole room, only when it holds two to four tasks', () => {
		const rooms = drawMany([
			due('Cuisine'),
			due('Cuisine'),
			due('Cuisine'),
			due('Salon'),
			...Array.from({ length: 5 }, () => due('Linge')),
			due('Autre'),
			due('Autre')
		]).filter(({ kind }) => kind === 'room');

		expect(rooms.length).toBeGreaterThan(0);
		for (const quest of rooms)
			expect(quest).toEqual({
				kind: 'room',
				title: 'Opération cuisine',
				icon: 'pot',
				room: 'Cuisine',
				targetCount: 3
			});
	});

	it('asks each member for a task only when they are several and there is one for each', () => {
		const tasksLeft = [due('Cuisine'), due('Salon')];

		expect(targets(drawMany(tasksLeft, 2), 'everyone')).toEqual([2]);
		expect(targets(drawMany(tasksLeft, 1), 'everyone')).toEqual([]);
		expect(targets(drawMany(tasksLeft, 3), 'everyone')).toEqual([]);
	});

	it('names the quest of a couple and of a larger household', () => {
		const tasksLeft = [due('Cuisine'), due('Salon'), due('Linge')];
		const title = (memberCount: number) =>
			drawMany(tasksLeft, memberCount).find(({ kind }) => kind === 'everyone')?.title;

		expect(title(2)).toBe('À nous deux');
		expect(title(3)).toBe('Tous ensemble');
	});

	it('asks to catch up only when a task is late', () => {
		expect(targets(drawMany([due('Cuisine'), due('Salon')]), 'late')).toEqual([]);
		expect(targets(drawMany([due('Cuisine'), due('Salon', YESTERDAY)]), 'late')).toEqual([1]);
		expect(targets(drawMany(Array.from({ length: 9 }, () => due('Salon', YESTERDAY))), 'late')).toEqual([4]);
	});
});

describe('the end of a quest', () => {
	const now = Date.parse('2026-03-10T17:00:20Z');
	const midnight = Date.parse('2026-03-10T23:00:00Z');
	const lastsUntil = (targetCount: number, endsBy = midnight) => {
		const end = questEnd({ now, endsBy, targetCount });
		return end && new Date(end).toISOString();
	};

	it('gives more time for more tasks, from 1 h 30 to 3 h', () => {
		expect(lastsUntil(1)).toBe('2026-03-10T18:30:00.000Z');
		expect(lastsUntil(2)).toBe('2026-03-10T19:00:00.000Z');
		expect(lastsUntil(4)).toBe('2026-03-10T20:00:00.000Z');
		expect(lastsUntil(6)).toBe('2026-03-10T20:00:00.000Z');
	});

	it('is cut at the end of the evening', () => {
		expect(lastsUntil(4, Date.parse('2026-03-10T18:45:00Z'))).toBe('2026-03-10T18:45:00.000Z');
	});

	it('does not exist when less than an hour is left', () => {
		expect(questEnd({ now, endsBy: now + HOUR_MS, targetCount: 1 })).toBe(now + HOUR_MS);
		expect(questEnd({ now, endsBy: now + HOUR_MS - 1, targetCount: 1 })).toBeNull();
	});
});

describe('the bonus', () => {
	it('grows with the number of tasks', () => {
		expect([1, 2, 3, 4].map(questBonus)).toEqual([10, 15, 20, 25]);
	});
});

describe('a task that counts for the quest', () => {
	const startedAt = new Date('2026-03-10T17:00:00Z');
	const task = { room: 'Cuisine', nextDueOn: TODAY, createdAt: new Date('2026-03-01T08:00:00Z') };
	const anyTask = { kind: 'count' as const, room: null, startedAt };

	it('is due today or late', () => {
		expect(countsForQuest(anyTask, task, TODAY)).toBe(true);
		expect(countsForQuest(anyTask, { ...task, nextDueOn: YESTERDAY }, TODAY)).toBe(true);
		expect(countsForQuest(anyTask, { ...task, nextDueOn: TOMORROW }, TODAY)).toBe(false);
	});

	it('existed when the quest started', () => {
		expect(countsForQuest(anyTask, { ...task, createdAt: startedAt }, TODAY)).toBe(true);
		expect(countsForQuest(anyTask, { ...task, createdAt: new Date(startedAt.getTime() + 1) }, TODAY)).toBe(false);
	});

	it('is in the room of the quest', () => {
		const kitchen = { kind: 'room' as const, room: 'Cuisine', startedAt };

		expect(countsForQuest(kitchen, task, TODAY)).toBe(true);
		expect(countsForQuest(kitchen, { ...task, room: 'Salon' }, TODAY)).toBe(false);
	});

	it('is late when the quest is about catching up', () => {
		const catchUp = { kind: 'late' as const, room: null, startedAt };

		expect(countsForQuest(catchUp, { ...task, nextDueOn: YESTERDAY }, TODAY)).toBe(true);
		expect(countsForQuest(catchUp, task, TODAY)).toBe(false);
	});
});

describe('the goal in words', () => {
	it.each([
		[{ kind: 'count', room: null, targetCount: 3 }, '3 tâches'],
		[{ kind: 'room', room: 'Cuisine', targetCount: 2 }, 'Cuisine : les 2 tâches'],
		[{ kind: 'everyone', room: null, targetCount: 2 }, 'Une tâche chacun'],
		[{ kind: 'late', room: null, targetCount: 1 }, 'Une tâche en retard'],
		[{ kind: 'late', room: null, targetCount: 3 }, '3 tâches en retard']
	] as const)('reads %o as « %s »', (quest, goal) => {
		expect(describeQuestGoal(quest)).toBe(goal);
	});
});
