export const mascotNames = ['tison', 'mousse', 'bzou', 'octave', 'piou'] as const;

export type MascotName = (typeof mascotNames)[number];

export const DEFAULT_MASCOT: MascotName = 'mousse';

export function isMascotName(value: unknown): value is MascotName {
	return (mascotNames as readonly unknown[]).includes(value);
}
