import type { GlyphName } from '#lib/brand/icons/glyphs.ts';
import type { MascotName } from '#lib/brand/mascots/types.ts';

export const members: { name: string; avatar: MascotName }[] = [
	{ name: 'Alex', avatar: 'piou' },
	{ name: 'Sam', avatar: 'bzou' }
];

export const navigation: { id: string; label: string; glyph: GlyphName }[] = [
	{ id: 'today', label: 'Accueil', glyph: 'home' },
	{ id: 'tasks', label: 'Tâches', glyph: 'tasks' },
	{ id: 'rewards', label: 'Cagnotte', glyph: 'gift' },
	{ id: 'history', label: 'Journal', glyph: 'history' },
	{ id: 'members', label: 'Foyer', glyph: 'couple' }
];
