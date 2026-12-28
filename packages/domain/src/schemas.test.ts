import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { householdInput, passkeyRequestInput, questInput, recurrenceInput, rewardInput, taskInput } from './schemas.ts';

function firstError(schema: z.ZodType, value: unknown) {
	return schema.safeParse(value).error?.issues[0]?.message;
}

const task = {
	title: 'Vaisselle',
	room: 'Cuisine',
	icon: 'dishes',
	points: 10,
	recurrence: { type: 'once' },
	startOn: '2026-03-10'
};

describe('taskInput', () => {
	it('trims the title and files an unknown room under Autre', () => {
		expect(taskInput.parse({ ...task, title: '  Vaisselle ', room: 'Cave' })).toMatchObject({
			title: 'Vaisselle',
			room: 'Autre'
		});
	});

	it('explains what is wrong in French', () => {
		expect(firstError(taskInput, { ...task, title: '   ' })).toBe('Titre : champ requis.');
		expect(firstError(taskInput, { ...task, title: 'a'.repeat(61) })).toBe('Titre : 60 caractères maximum.');
		expect(firstError(taskInput, { ...task, points: 0 })).toBe('Points : nombre entre 1 et 100.');
		expect(firstError(taskInput, { ...task, points: null })).toBe('Points : nombre entre 1 et 100.');
		expect(firstError(taskInput, { ...task, startOn: '2026-02-30' })).toBe('Date invalide.');
	});

	it('accepts a drawing or one emoji as icon, and falls back when empty', () => {
		expect(taskInput.parse({ ...task, icon: '' }).icon).toBe('broom');
		expect(taskInput.parse({ ...task, icon: '👩‍🍳' }).icon).toBe('👩‍🍳');
		expect(firstError(taskInput, { ...task, icon: 'x' })).toBe('Icône invalide.');
		expect(firstError(taskInput, { ...task, icon: '🍕🍕' })).toBe('Icône invalide.');
	});
});

describe('recurrenceInput', () => {
	it('sorts weekdays and drops duplicates', () => {
		expect(recurrenceInput.parse({ type: 'weekly_days', days: [4, 1, 4] })).toEqual({
			type: 'weekly_days',
			days: [1, 4]
		});
	});

	it('refuses an empty week, a zero interval and an unknown rhythm', () => {
		expect(firstError(recurrenceInput, { type: 'weekly_days', days: [] })).toBe(
			'Choisis au moins un jour de la semaine.'
		);
		expect(firstError(recurrenceInput, { type: 'every_n_days', interval: 0 })).toBe(
			'Intervalle : nombre entre 1 et 365.'
		);
		expect(firstError(recurrenceInput, { type: 'yearly' })).toBe('Récurrence invalide.');
	});
});

describe('rewards and quests', () => {
	it('refuses a free reward but allows a quest without bonus', () => {
		expect(firstError(rewardInput, { title: 'Pizza', icon: 'pizza', costPoints: 0 })).toBe(
			'Coût : nombre entre 1 et 100000.'
		);
		expect(questInput.parse({ title: 'Lessives', icon: '', targetCount: 5, bonusPoints: 0 })).toMatchObject({
			icon: 'trophy',
			description: ''
		});
	});
});

describe('householdInput', () => {
	const household = {
		name: 'La cabane',
		timezone: 'Europe/Paris',
		myName: 'Alex',
		mascot: 'piou',
		otherNames: ['Sam', ' ']
	};

	it('ignores empty names and unknown timezones', () => {
		expect(householdInput.parse({ ...household, timezone: 'Mars/Olympus' })).toMatchObject({
			timezone: 'UTC',
			otherNames: ['Sam']
		});
	});

	it('stops at six members, the creator included', () => {
		expect(householdInput.safeParse({ ...household, otherNames: ['b', 'c', 'd', 'e', 'f'] }).success).toBe(true);
		expect(firstError(householdInput, { ...household, otherNames: ['b', 'c', 'd', 'e', 'f', 'g'] })).toBe(
			'6 membres maximum.'
		);
	});
});

it('refuses an unknown passkey purpose', () => {
	expect(firstError(passkeyRequestInput, { purpose: 'steal' })).toBe('Demande invalide.');
});
