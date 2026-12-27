import { mascotNames, type MascotName } from '#lib/brand/mascots/types.ts';
import { MEMBER_COLORS } from '#lib/constants.ts';

type Appearance = { mascot: MascotName; color: string };

export function pickAppearance(taken: Appearance[]): Appearance {
	return {
		mascot: mascotNames.find((name) => !taken.some((member) => member.mascot === name)) ?? mascotNames[taken.length % mascotNames.length],
		color: MEMBER_COLORS.find((color) => !taken.some((member) => member.color === color)) ?? MEMBER_COLORS[taken.length % MEMBER_COLORS.length]
	};
}
