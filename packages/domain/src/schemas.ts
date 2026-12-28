import { z } from 'zod';
import { ROOMS } from './catalog.ts';
import { isIsoDate, isValidTimezone } from './dates.ts';
import { isIcon, type ObjectName } from './icons.ts';
import { mascotNames } from './mascots.ts';
import { MAX_MEMBERS, MEMBER_COLORS } from './members.ts';

const MAX_NAME_LENGTH = 30;
const MAX_CREDENTIAL_ID_LENGTH = 1400;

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
const mascot = z.enum(mascotNames, 'Choisis une mascotte.');

export const idParam = z.object({ id: z.uuid('Identifiant invalide.') });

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
	points: whole('Points', 1, 100),
	recurrence: recurrenceInput,
	startOn: isoDate
});

export const completionInput = z.object({ lastCompletionId: z.uuid('Identifiant invalide.').nullable() });
export const taskActivityInput = z.object({ active: z.boolean() });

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
	myName: text('Ton prénom', MAX_NAME_LENGTH),
	mascot,
	otherNames: z
		.array(z.string().trim().max(MAX_NAME_LENGTH, `Prénom : ${MAX_NAME_LENGTH} caractères maximum.`))
		.transform((names) => names.filter(Boolean))
		.refine((names) => names.length < MAX_MEMBERS, `${MAX_MEMBERS} membres maximum.`)
});

export const passphraseInput = z.object({
	householdName: text('Nom du foyer', 40),
	passphrase: text('Mot de passe', 128)
});

const inviteToken = z.string().min(1).max(100);

export const inviteParam = z.object({ token: inviteToken });
export const inviteInput = z.object({ memberId: z.uuid('Identifiant invalide.') });

export const deviceReviewInput = z.object({
	deviceId: text('Appareil', MAX_CREDENTIAL_ID_LENGTH),
	verdict: z.enum(['trust', 'evict'])
});

export const passkeyRequestInput = z.discriminatedUnion(
	'purpose',
	[
		z.object({ purpose: z.literal('enter') }),
		z.object({ purpose: z.literal('create'), household: householdInput }),
		z.object({ purpose: z.literal('join'), token: inviteToken, profile: joinProfileInput.optional() }),
		z.object({ purpose: z.literal('protect') })
	],
	'Demande invalide.'
);

const unverifiable = 'Vérification impossible, réessaie.';
const encoded = z.string(unverifiable).min(1, unverifiable).max(20_000, unverifiable);

const credentialFields = {
	id: encoded.max(MAX_CREDENTIAL_ID_LENGTH, unverifiable),
	rawId: encoded,
	type: z.literal('public-key', unverifiable)
};

export const registrationInput = z.object(
	{
		...credentialFields,
		response: z.object(
			{
				clientDataJSON: encoded,
				attestationObject: encoded,
				transports: z.array(z.string().max(40)).max(10).default([])
			},
			unverifiable
		)
	},
	unverifiable
);

export const authenticationInput = z.object(
	{
		...credentialFields,
		response: z.object({ clientDataJSON: encoded, authenticatorData: encoded, signature: encoded }, unverifiable)
	},
	unverifiable
);

const ceremony = z.string('La demande a expiré, réessaie.');

export const signInInput = z.object({ ceremony, credential: authenticationInput });
export const protectInput = z.object({ ceremony, credential: registrationInput });
export const createHouseholdInput = z.object({ ceremony, credential: registrationInput, household: householdInput });
export const acceptInviteInput = z.object({
	ceremony,
	credential: registrationInput,
	profile: joinProfileInput.optional()
});

export type RecurrenceInput = z.input<typeof recurrenceInput>;
export type TaskInput = z.output<typeof taskInput>;
export type RewardInput = z.output<typeof rewardInput>;
export type QuestInput = z.output<typeof questInput>;
export type ProfileInput = z.output<typeof profileInput>;
export type JoinProfileInput = z.output<typeof joinProfileInput>;
export type HouseholdInput = z.output<typeof householdInput>;
export type PasskeyRequest = z.output<typeof passkeyRequestInput>;
export type PasskeyPurpose = PasskeyRequest['purpose'];
export type RegistrationInput = z.output<typeof registrationInput>;
export type AuthenticationInput = z.output<typeof authenticationInput>;
export type RegistrationCredential = z.input<typeof registrationInput>;
