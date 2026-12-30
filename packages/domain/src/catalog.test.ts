import { describe, expect, it } from 'vitest';
import {
	QUEST_ICONS,
	REWARD_ICONS,
	ROOM_ICONS,
	ROOMS,
	TASK_ICON_GROUPS,
	TASK_ICONS,
	TASK_SUGGESTIONS
} from './catalog.ts';
import { isIcon, objectNames } from './icons.ts';

describe('the icon catalog', () => {
	it('lists each object name once', () => {
		expect(new Set(objectNames).size).toBe(objectNames.length);
	});

	it('only offers known objects', () => {
		const offered = [...TASK_ICONS, ...REWARD_ICONS, ...QUEST_ICONS, ...Object.values(ROOM_ICONS)];
		for (const icon of offered) expect(objectNames).toContain(icon);
	});

	it('offers each task icon once, by category', () => {
		expect(new Set(TASK_ICONS).size).toBe(TASK_ICONS.length);
		for (const group of TASK_ICON_GROUPS) expect(group.icons.length).toBeGreaterThan(0);
	});

	it('draws every object of the catalog', () => {
		for (const icon of TASK_ICONS) expect(isIcon(icon)).toBe(true);
	});

	it('keeps Autre as the last room, for rooms that are not listed', () => {
		expect(ROOMS.at(-1)).toBe('Autre');
		expect(ROOMS).toEqual(expect.arrayContaining(['Cuisine', 'Salle de bain', 'Garage', 'Animaux', 'Administratif']));
	});

	it('suggests tasks of a known room with a known icon', () => {
		for (const suggestion of TASK_SUGGESTIONS) {
			expect(ROOMS).toContain(suggestion.room);
			expect(TASK_ICONS).toContain(suggestion.icon);
		}
	});
});
