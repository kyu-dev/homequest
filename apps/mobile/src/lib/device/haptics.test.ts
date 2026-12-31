import { beforeEach, describe, expect, it, vi } from 'vitest';
import { successFeedback, tapFeedback } from './haptics.ts';

const vibrate = vi.fn<(pattern: number | number[]) => boolean>();

beforeEach(() => {
	vibrate.mockReset();
	vi.stubGlobal('navigator', { vibrate });
});

describe('tapFeedback on the web', () => {
	it('gives a short vibration', () => {
		tapFeedback();

		expect(vibrate).toHaveBeenCalledWith(15);
	});

	it('does nothing when the browser cannot vibrate', () => {
		vi.stubGlobal('navigator', {});

		expect(() => tapFeedback()).not.toThrow();
	});
});

describe('successFeedback on the web', () => {
	it('gives a celebratory vibration pattern', () => {
		successFeedback();

		expect(vibrate).toHaveBeenCalledWith([20, 40, 20]);
	});

	it('does nothing when the browser cannot vibrate', () => {
		vi.stubGlobal('navigator', {});

		expect(() => successFeedback()).not.toThrow();
	});
});
