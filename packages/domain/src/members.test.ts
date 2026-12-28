import { expect, it } from 'vitest';
import { MAX_MEMBERS, MEMBER_COLORS, pickAppearance } from './members.ts';
import { mascotNames } from './mascots.ts';

it('gives each member a free mascot and color', () => {
	expect(pickAppearance([])).toEqual({ mascot: 'tison', color: MEMBER_COLORS[0] });
	expect(pickAppearance([{ mascot: 'tison', color: '#58A57B' }])).toEqual({
		mascot: 'mousse',
		color: MEMBER_COLORS[1]
	});
});

it('still answers when every mascot is taken', () => {
	const members: ReturnType<typeof pickAppearance>[] = [];
	while (members.length < MAX_MEMBERS) members.push(pickAppearance(members));
	expect(new Set(members.map((member) => member.color)).size).toBe(MAX_MEMBERS);
	expect(new Set(members.map((member) => member.mascot)).size).toBe(mascotNames.length);
});
