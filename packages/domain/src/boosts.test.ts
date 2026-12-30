import { describe, expect, it } from 'vitest';
import { boostedPoints, pickBoost, type Boost } from './boosts.ts';

const NOON = Date.parse('2026-03-10T12:00:00Z');
const SIX_PM = Date.parse('2026-03-10T17:00:00Z');

function boost(changes: Partial<Boost> = {}): Boost {
	return { id: 'b', title: 'Rush', icon: 'flame', multiplier: 2, room: null, endsAt: SIX_PM, ...changes };
}

describe('pickBoost', () => {
	it('ignores an ended bonus, the end of the window being excluded', () => {
		expect(pickBoost([boost({ endsAt: NOON - 1 })], 'Cuisine', NOON)).toBeNull();
		expect(pickBoost([boost()], 'Cuisine', SIX_PM - 1)).not.toBeNull();
		expect(pickBoost([boost()], 'Cuisine', SIX_PM)).toBeNull();
	});

	it('applies a bonus without a scope to every room', () => {
		expect(pickBoost([boost()], 'Salon', NOON)?.multiplier).toBe(2);
	});

	it('limits a scoped bonus to its room', () => {
		const kitchen = boost({ room: 'Cuisine' });
		expect(pickBoost([kitchen], 'Cuisine', NOON)).toEqual(kitchen);
		expect(pickBoost([kitchen], 'Salon', NOON)).toBeNull();
	});

	it('never stacks: the highest multiplier wins, then the one ending first', () => {
		const double = boost({ id: 'x2' });
		const triple = boost({ id: 'x3', multiplier: 3, endsAt: SIX_PM + 1000 });
		const earlierTriple = boost({ id: 'x3b', multiplier: 3, endsAt: SIX_PM });
		expect(pickBoost([double, triple], 'Cuisine', NOON)?.id).toBe('x3');
		expect(pickBoost([triple, double], 'Cuisine', NOON)?.id).toBe('x3');
		expect(pickBoost([triple, earlierTriple], 'Cuisine', NOON)?.id).toBe('x3b');
		expect(pickBoost([earlierTriple, triple], 'Cuisine', NOON)?.id).toBe('x3b');
	});

	it('returns nothing without a bonus', () => {
		expect(pickBoost([], 'Cuisine', NOON)).toBeNull();
	});
});

describe('boostedPoints', () => {
	it('multiplies the points, or leaves them as they are', () => {
		expect(boostedPoints(10, boost({ multiplier: 3 }))).toBe(30);
		expect(boostedPoints(10, null)).toBe(10);
	});
});
