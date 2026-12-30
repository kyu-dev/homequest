import { describe, expect, it } from 'vitest';
import { COMMIT_DISTANCE, decideAxis, MAX_PULL, pull, settle } from './ui/swipe.ts';

describe('decideAxis', () => {
	it('waits for a real movement before deciding', () => {
		expect(decideAxis(4, 3)).toBe('undecided');
		expect(decideAxis(0, 0)).toBe('undecided');
	});

	it('lets a vertical scroll go, even a slightly diagonal one', () => {
		expect(decideAxis(2, 40)).toBe('vertical');
		expect(decideAxis(20, 24)).toBe('vertical');
		expect(decideAxis(-14, 18)).toBe('vertical');
	});

	it('takes a clearly horizontal movement, in both directions', () => {
		expect(decideAxis(30, 4)).toBe('horizontal');
		expect(decideAxis(-30, 8)).toBe('horizontal');
	});
});

describe('pull', () => {
	it('follows the finger up to the commit distance', () => {
		expect(pull(40, true, true)).toBe(40);
		expect(pull(-40, true, true)).toBe(-40);
	});

	it('resists, then stops, past the commit distance', () => {
		expect(pull(COMMIT_DISTANCE + 40, true, true)).toBeLessThan(COMMIT_DISTANCE + 40);
		expect(pull(1000, true, true)).toBe(MAX_PULL);
		expect(pull(-1000, true, true)).toBe(-MAX_PULL);
	});

	it('does not move towards a side that has no action', () => {
		expect(pull(60, false, true)).toBe(0);
		expect(pull(-60, true, false)).toBe(0);
	});
});

describe('settle', () => {
	it('triggers the leading action past the distance to the right', () => {
		expect(settle(COMMIT_DISTANCE)).toBe('leading');
	});

	it('triggers the trailing action past the distance to the left', () => {
		expect(settle(-COMMIT_DISTANCE)).toBe('trailing');
	});

	it('does nothing for a short swipe', () => {
		expect(settle(COMMIT_DISTANCE - 1)).toBeNull();
		expect(settle(-(COMMIT_DISTANCE - 1))).toBeNull();
		expect(settle(0)).toBeNull();
	});
});
