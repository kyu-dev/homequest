import { expect, it } from 'vitest';
import { canUndo } from './undo.ts';

const completedAt = new Date('2026-03-10T21:00:00.000Z');

it('allows undo right away and after midnight', () => {
	expect(canUndo(completedAt, completedAt)).toBe(true);
	expect(canUndo(completedAt, new Date('2026-03-11T00:00:01Z'))).toBe(true);
});

it('closes the window just after 24 hours', () => {
	expect(canUndo(completedAt, new Date('2026-03-11T21:00:00.000Z'))).toBe(true);
	expect(canUndo(completedAt, new Date('2026-03-11T21:00:00.001Z'))).toBe(false);
});
