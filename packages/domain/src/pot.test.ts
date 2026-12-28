import { expect, it } from 'vitest';
import { applyPoints, canUnlock } from './pot.ts';

it('credits and debits the pot', () => {
	expect(applyPoints(10, 15)).toBe(25);
	expect(applyPoints(25, -10)).toBe(15);
});

it('never goes below zero', () => {
	expect(applyPoints(5, -10)).toBe(0);
	expect(applyPoints(0, -1)).toBe(0);
});

it('unlocks a reward from its exact cost', () => {
	expect(canUnlock(100, 100)).toBe(true);
	expect(canUnlock(99, 100)).toBe(false);
});
