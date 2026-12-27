import type { MascotName } from '#lib/brand/mascots/types.ts';
import { MAX_MEMBERS } from '#lib/constants.ts';
import { isValidTimezone } from '#lib/dates.ts';
import { FormError, readMascot, readText } from './forms';

const MAX_NAME_LENGTH = 30;

export type HouseholdDraft = { name: string; timezone: string; myName: string; mascot: MascotName; otherNames: string[] };

export function readMyName(form: FormData): string {
	return readText(form, 'myName', { label: 'Ton prénom', max: MAX_NAME_LENGTH });
}

export function readHouseholdDraft(form: FormData): HouseholdDraft {
	const timezone = String(form.get('timezone') ?? '');
	const otherNames = form
		.getAll('memberName')
		.map((value) => String(value).trim())
		.filter(Boolean);
	if (otherNames.length >= MAX_MEMBERS) throw new FormError(`${MAX_MEMBERS} membres maximum.`);
	if (otherNames.some((name) => name.length > MAX_NAME_LENGTH)) throw new FormError(`Prénom : ${MAX_NAME_LENGTH} caractères maximum.`);

	return {
		myName: readMyName(form),
		mascot: readMascot(form),
		otherNames,
		name: readText(form, 'householdName', { label: 'Nom du foyer', max: 40 }),
		timezone: isValidTimezone(timezone) ? timezone : 'UTC'
	};
}
