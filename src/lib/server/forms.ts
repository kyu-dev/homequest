import { fail } from '@sveltejs/kit';
import { toObjectName, type ObjectName } from '#lib/brand/icons/objects.ts';
import { isMascotName, type MascotName } from '#lib/brand/mascots/types.ts';

export class FormError extends Error {}

type TextOptions = { label: string; max?: number; optional?: boolean };
type IntOptions = { label: string; min?: number; max?: number; fallback?: number };

export function readText(form: FormData, name: string, { label, max = 80, optional = false }: TextOptions): string {
	const value = String(form.get(name) ?? '').trim();
	if (!value && !optional) throw new FormError(`${label} : champ requis.`);
	if (value.length > max) throw new FormError(`${label} : ${max} caractères maximum.`);
	return value;
}

export function readInt(form: FormData, name: string, { label, min = 0, max = 10_000, fallback }: IntOptions): number {
	const raw = String(form.get(name) ?? '').trim();
	if (!raw && fallback !== undefined) return fallback;
	const value = Number(raw);
	if (!Number.isInteger(value) || value < min || value > max) {
		throw new FormError(`${label} : nombre entre ${min} et ${max}.`);
	}
	return value;
}

export function readIcon(form: FormData, name: string, fallback: ObjectName): string {
	const value = String(form.get(name) ?? '').trim();
	if (!value) return fallback;
	if (toObjectName(value)) return value;
	const graphemes = [...new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(value)];
	if (graphemes.length !== 1 || /^[\p{L}\p{N}\p{P}\s]$/u.test(value)) throw new FormError('Icône invalide.');
	return value;
}

export function readMascot(form: FormData, name = 'mascot'): MascotName {
	const value = form.get(name);
	if (!isMascotName(value)) throw new FormError('Choisis une mascotte.');
	return value;
}

export function readId(form: FormData, name = 'id'): string {
	const value = String(form.get(name) ?? '');
	if (!/^[0-9a-f-]{36}$/.test(value)) throw new FormError('Identifiant invalide.');
	return value;
}

export async function handleForm<T>(run: () => Promise<T>) {
	try {
		return await run();
	} catch (error) {
		if (error instanceof FormError) return fail(400, { error: error.message });
		throw error;
	}
}
