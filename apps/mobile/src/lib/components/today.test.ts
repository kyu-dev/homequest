import { describe, expect, it } from 'vitest';
import { canSkipTask, completionCredit, mascotMood, todayHeadline } from './today.ts';

const TODAY = '2026-06-10';

describe('canSkipTask', () => {
	it('lets a recurring task due today be skipped', () => {
		const task = { recurring: true, nextDueOn: TODAY };

		const skippable = canSkipTask(task, TODAY);

		expect(skippable).toBe(true);
	});

	it('lets an overdue recurring task be skipped', () => {
		const task = { recurring: true, nextDueOn: '2026-06-08' };

		const skippable = canSkipTask(task, TODAY);

		expect(skippable).toBe(true);
	});

	it('never skips a recurring task that is not due yet', () => {
		const task = { recurring: true, nextDueOn: '2026-06-11' };

		const skippable = canSkipTask(task, TODAY);

		expect(skippable).toBe(false);
	});

	it('never skips a one-off task', () => {
		const task = { recurring: false, nextDueOn: TODAY };

		const skippable = canSkipTask(task, TODAY);

		expect(skippable).toBe(false);
	});
});

describe('mascotMood', () => {
	it('cheers right after a completion, even with overdue tasks', () => {
		const day = { cheering: true, overdueCount: 2, todoCount: 3, doneCount: 1 };

		const mood = mascotMood(day);

		expect(mood).toBe('cheer');
	});

	it('nudges when tasks are overdue', () => {
		const day = { cheering: false, overdueCount: 1, todoCount: 2, doneCount: 0 };

		const mood = mascotMood(day);

		expect(mood).toBe('nudge');
	});

	it('sleeps when everything planned is done', () => {
		const day = { cheering: false, overdueCount: 0, todoCount: 0, doneCount: 3 };

		const mood = mascotMood(day);

		expect(mood).toBe('sleep');
	});

	it('stays happy when nothing is planned', () => {
		const day = { cheering: false, overdueCount: 0, todoCount: 0, doneCount: 0 };

		const mood = mascotMood(day);

		expect(mood).toBe('happy');
	});

	it('stays happy while tasks remain to do', () => {
		const day = { cheering: false, overdueCount: 0, todoCount: 2, doneCount: 1 };

		const mood = mascotMood(day);

		expect(mood).toBe('happy');
	});
});

describe('todayHeadline', () => {
	it('counts the tasks left to do', () => {
		const day = { todoCount: 2, doneCount: 1 };

		const headline = todayHeadline(day);

		expect(headline).toBe('Encore 2 aujourd’hui');
	});

	it('says everything is done once the list is empty', () => {
		const day = { todoCount: 0, doneCount: 3 };

		const headline = todayHeadline(day);

		expect(headline).toBe('Tout est fait');
	});

	it('says nothing is planned on an empty day', () => {
		const day = { todoCount: 0, doneCount: 0 };

		const headline = todayHeadline(day);

		expect(headline).toBe('Rien de prévu aujourd’hui');
	});
});

describe('completionCredit', () => {
	it('names the member who did the task alone', () => {
		const names = ['alex'];

		const credit = completionCredit(names);

		expect(credit).toBe('alex');
	});

	it('names both members of a shared task', () => {
		const names = ['alex', 'sam'];

		const credit = completionCredit(names);

		expect(credit).toBe('alex et sam');
	});

	it('names every participant of a larger household', () => {
		const names = ['alex', 'sam', 'zoe'];

		const credit = completionCredit(names);

		expect(credit).toBe('alex, sam et zoe');
	});

	it('says former member when nobody can be named', () => {
		const names: string[] = [];

		const credit = completionCredit(names);

		expect(credit).toBe('Ancien membre');
	});
});
