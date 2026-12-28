import { DEFAULT_MASCOT, mascotNames, type MascotName } from './mascots.ts';

const FIRST_COLOR = '#58A57B';

export const MEMBER_COLORS = [FIRST_COLOR, '#F28C6B', '#F4B942', '#7FA7D9', '#B58BD6', '#E87FA4'];

export const MAX_MEMBERS = 6;

type Appearance = { mascot: MascotName; color: string };

function firstFree<T>(options: readonly T[], taken: T[], fallback: T): T {
	return options.find((option) => !taken.includes(option)) ?? options[taken.length % options.length] ?? fallback;
}

export function pickAppearance(taken: Appearance[]): Appearance {
	return {
		mascot: firstFree(
			mascotNames,
			taken.map((member) => member.mascot),
			DEFAULT_MASCOT
		),
		color: firstFree(
			MEMBER_COLORS,
			taken.map((member) => member.color),
			FIRST_COLOR
		)
	};
}
