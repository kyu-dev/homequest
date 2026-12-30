import { describe, expect, it } from 'vitest';
import { DEFAULT_MASCOT, isMascotName, mascotNames } from './mascots.ts';

describe('isMascotName', () => {
	it('recognizes every mascot of the catalog, including the default', () => {
		for (const name of mascotNames) expect(isMascotName(name)).toBe(true);
		expect(isMascotName(DEFAULT_MASCOT)).toBe(true);
	});

	it('rejects anything that is not a mascot name', () => {
		expect(isMascotName('dragon')).toBe(false);
		expect(isMascotName('')).toBe(false);
		expect(isMascotName(42)).toBe(false);
		expect(isMascotName(null)).toBe(false);
		expect(isMascotName(undefined)).toBe(false);
	});
});
