import { z } from 'zod';
import { MAX_MULTIPLIER, MIN_MULTIPLIER } from './boosts.ts';
import { ROOMS } from './catalog.ts';
import { isIsoDate, isValidTimezone } from './dates.ts';
import { isEffortPoints } from './effort.ts';
import { isIcon, type ObjectName } from './icons.ts';
import { mascotNames } from './mascots.ts';
import { MAX_MEMBERS, MEMBER_COLORS } from './members.ts';

const MAX_NAME_LENGTH = 30;

function text(label: string, max: number) {
	const required = `${label} : champ requis.`;
	return z.string(required).trim().min(1, required).max(max, `${label} : ${max} caractères maximum.`);
}

function optionalText(label: string, max: number) {
	return z.string().trim().max(max, `${label} : ${max} caractères maximum.`).default('');
}

function whole(label: string, min: number, max: number) {
	const message = `${label} : nombre entre ${min} et ${max}.`;
	return z.number(message).int(message).min(min, message).max(max, message);
}

function icon(fallback: ObjectName) {
	return z
		.string()
		.trim()
		.transform((value) => value || fallback)
		.refine(isIcon, 'Icône invalide.');
}

const isoDate = z.string('Date invalide.').refine(isIsoDate, 'Date invalide.');
const effortPoints = z
	.number('Points : choisis un niveau d’effort.')
	.refine(isEffortPoints, 'Points : choisis un niveau d’effort.');
const mascot = z.enum(mascotNames, 'Choisis une mascotte.');
const email = z.string().trim().pipe(z.email('E-mail invalide.'));
const password = z
	.string('Mot de passe : champ requis.')
	.min(8, 'Mot de passe : 8 caractères minimum.')
	.max(128, 'Mot de passe : 128 caractères maximum.');

export const idParam = z.object({ id: z.uuid('Identifiant invalide.') });

export const signUpInput = z.object({
	name: text('Ton prénom', MAX_NAME_LENGTH),
	email,
	password
});

export const signInInput = z.object({
	email,
	password: z
		.string('Mot de passe : champ requis.')
		.min(1, 'Mot de passe : champ requis.')
		.max(128, 'Mot de passe : 128 caractères maximum.')
});

export const recurrenceInput = z.discriminatedUnion(
	'type',
	[
		z.object({ type: z.literal('once') }),
		z.object({ type: z.literal('every_n_days'), interval: whole('Intervalle', 1, 365) }),
		z.object({
			type: z.literal('weekly_days'),
			days: z
				.array(z.number().int().min(0).max(6))
				.min(1, 'Choisis au moins un jour de la semaine.')
				.transform((days) => [...new Set(days)].sort())
		}),
		z.object({ type: z.literal('monthly'), interval: whole('Intervalle', 1, 365) })
	],
	'Récurrence invalide.'
);

export const taskInput = z.object({
	title: text('Titre', 60),
	room: text('Pièce', 30).transform((room) => (ROOMS.includes(room) ? room : 'Autre')),
	icon: icon('broom'),
	points: effortPoints,
	recurrence: recurrenceInput,
	startOn: isoDate,
	shared: z.boolean().default(false)
});

export const taskUpdateInput = taskInput.extend({ seenDueOn: isoDate, shared: z.boolean().optional() });

export const completionInput = z.object({
	lastCompletionId: z.uuid('Identifiant invalide.').nullable(),
	seenDueOn: isoDate.optional()
});
export const skipInput = z.object({ lastCompletionId: z.uuid('Identifiant invalide.').nullable(), seenDueOn: isoDate });
export const taskActivityInput = z.object({ active: z.boolean() });
export const taskSharedInput = z.object({ shared: z.boolean() });

export const rewardInput = z.object({
	title: text('Titre', 60),
	description: optionalText('Description', 200),
	icon: icon('gift'),
	costPoints: whole('Coût', 1, 100_000)
});

export const rewardPinInput = z.object({ pinned: z.boolean() });
export const redemptionInput = z.object({ lastRedemptionId: z.uuid('Identifiant invalide.').nullable() });

export const questInput = z.object({
	title: text('Titre', 60),
	description: optionalText('Description', 200),
	icon: icon('trophy'),
	targetCount: whole('Objectif', 1, 1000),
	bonusPoints: whole('Bonus', 0, 10_000)
});

export const boostInput = z.object({
	title: text('Titre', 60),
	icon: icon('flame'),
	multiplier: whole('Multiplicateur', MIN_MULTIPLIER, MAX_MULTIPLIER),
	room: z
		.string()
		.nullable()
		.refine((room) => room === null || ROOMS.includes(room), 'Pièce invalide.'),
	endsAt: z.number('Fin : date invalide.').int('Fin : date invalide.')
});

export const questStepInput = z.object({ currentCount: whole('Avancement', 0, 1000) });

export const newMemberInput = z.object({ name: text('Prénom', MAX_NAME_LENGTH) });
export const mascotInput = z.object({ mascot });

export const profileInput = z.object({
	name: text('Prénom', MAX_NAME_LENGTH),
	color: z.enum(MEMBER_COLORS, 'Couleur invalide.')
});

export const joinProfileInput = z.object({ name: text('Ton prénom', MAX_NAME_LENGTH), mascot });

export const householdInput = z.object({
	name: text('Nom du foyer', 40),
	timezone: z.string().transform((timezone) => (isValidTimezone(timezone) ? timezone : 'UTC')),
	mascot,
	otherNames: z
		.array(z.string().trim().max(MAX_NAME_LENGTH, `Prénom : ${MAX_NAME_LENGTH} caractères maximum.`))
		.transform((names) => names.filter(Boolean))
		.refine((names) => names.length < MAX_MEMBERS, `${MAX_MEMBERS} membres maximum.`)
});

const inviteToken = z.string().min(1).max(100);

export const inviteParam = z.object({ token: inviteToken });
export const inviteInput = z.object({ memberId: z.uuid('Identifiant invalide.') });
export const acceptInviteInput = z.object({ profile: joinProfileInput.optional() });

export type RecurrenceInput = z.input<typeof recurrenceInput>;
export type TaskInput = z.output<typeof taskInput>;
export type SkipInput = z.output<typeof skipInput>;
export type TaskUpdateInput = z.output<typeof taskUpdateInput>;
export type RewardInput = z.output<typeof rewardInput>;
export type BoostInput = z.output<typeof boostInput>;
export type QuestInput = z.output<typeof questInput>;
export type ProfileInput = z.output<typeof profileInput>;
export type JoinProfileInput = z.output<typeof joinProfileInput>;
export type HouseholdInput = z.output<typeof householdInput>;
export type SignUpInput = z.output<typeof signUpInput>;
export type SignInInput = z.output<typeof signInInput>;
export type AcceptInviteInput = z.output<typeof acceptInviteInput>;
