import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
	boostInput,
	householdInput,
	questInput,
	recurrenceInput,
	rewardInput,
	signInInput,
	signUpInput,
	taskInput,
	taskUpdateInput
} from './schemas.ts';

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
		expect(firstError(taskInput, { ...task, points: 0 })).toBe('Points : choisis un niveau d’effort.');
		expect(firstError(taskInput, { ...task, points: null })).toBe('Points : choisis un niveau d’effort.');
		expect(firstError(taskInput, { ...task, startOn: '2026-02-30' })).toBe('Date invalide.');
	});

	it('accepts only the points of an effort level', () => {
		for (const points of [5, 10, 20, 30]) expect(taskInput.parse({ ...task, points }).points).toBe(points);
		for (const points of [1, 7, 15, 25, 99])
			expect(firstError(taskInput, { ...task, points })).toBe('Points : choisis un niveau d’effort.');
	});

	it('accepts a drawing or one emoji as icon, and falls back when empty', () => {
		expect(taskInput.parse({ ...task, icon: '' }).icon).toBe('broom');
		expect(taskInput.parse({ ...task, icon: '👩‍🍳' }).icon).toBe('👩‍🍳');
		expect(firstError(taskInput, { ...task, icon: 'x' })).toBe('Icône invalide.');
		expect(firstError(taskInput, { ...task, icon: '🍕🍕' })).toBe('Icône invalide.');
	});
});

describe('taskUpdateInput', () => {
	it('requires the due date seen when the form was opened', () => {
		expect(taskUpdateInput.parse({ ...task, seenDueOn: '2026-03-10' }).seenDueOn).toBe('2026-03-10');
		expect(firstError(taskUpdateInput, task)).toBe('Date invalide.');
		expect(firstError(taskUpdateInput, { ...task, seenDueOn: '2026-02-30' })).toBe('Date invalide.');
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

describe('boostInput', () => {
	const boost = {
		title: 'Rush',
		icon: 'flame',
		multiplier: 2,
		room: null,
		endsAt: Date.parse('2026-03-10T17:00:00Z')
	};

	it('accepts a bonus for the whole house or for one room of the catalog', () => {
		expect(boostInput.parse(boost)).toMatchObject({ room: null });
		expect(boostInput.parse({ ...boost, room: 'Cuisine' })).toMatchObject({ room: 'Cuisine' });
	});

	it('refuses a room that is not in the catalog', () => {
		expect(firstError(boostInput, { ...boost, room: 'Cave' })).toBe('Pièce invalide.');
	});

	it('refuses a multiplier outside the allowed range', () => {
		expect(firstError(boostInput, { ...boost, multiplier: 1 })).toBe('Multiplicateur : nombre entre 2 et 5.');
		expect(firstError(boostInput, { ...boost, multiplier: 6 })).toBe('Multiplicateur : nombre entre 2 et 5.');
	});
});

describe('householdInput', () => {
	const household = {
		name: 'La cabane',
		timezone: 'Europe/Paris',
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

describe('signUpInput', () => {
	it('trims the name and explains a bad email or a short password in French', () => {
		expect(signUpInput.parse({ name: '  Alex ', email: ' Alex@Exemple.fr ', password: 'mot-de-passe' })).toMatchObject({
			name: 'Alex',
			email: 'Alex@Exemple.fr'
		});
		expect(firstError(signUpInput, { name: 'Alex', email: 'pas-un-email', password: 'mot-de-passe' })).toBe(
			'E-mail invalide.'
		);
		expect(firstError(signUpInput, { name: 'Alex', email: 'a@b.fr', password: 'court' })).toBe(
			'Mot de passe : 8 caractères minimum.'
		);
		expect(firstError(signUpInput, { name: '   ', email: 'a@b.fr', password: 'mot-de-passe' })).toBe(
			'Ton prénom : champ requis.'
		);
	});
});

describe('signInInput', () => {
	it('requires an email and a non-empty password', () => {
		expect(firstError(signInInput, { email: 'a@b.fr', password: '' })).toBe('Mot de passe : champ requis.');
		expect(firstError(signInInput, { email: 'nope', password: 'mot-de-passe' })).toBe('E-mail invalide.');
	});
});

describe('shared in a task edit', () => {
	it('is not invented when missing, so an old client cannot unshare a task', () => {
		expect(taskUpdateInput.parse({ ...task, seenDueOn: '2026-03-10' })).not.toHaveProperty('shared');
		expect(taskUpdateInput.parse({ ...task, seenDueOn: '2026-03-10', shared: true })).toMatchObject({ shared: true });
	});

	it('still defaults to not shared when creating', () => {
		expect(taskInput.parse(task)).toMatchObject({ shared: false });
	});
});
