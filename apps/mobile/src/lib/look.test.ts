import { DEFAULT_MASCOT } from '@homequest/domain';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyLook, readLook } from './look.ts';

const stored = new Map<string, string>();
const storage = {
	getItem: (key: string) => stored.get(key) ?? null,
	setItem: (key: string, value: string) => stored.set(key, value),
	removeItem: (key: string) => stored.delete(key)
};
const documentElement = { dataset: {} as Record<string, string> };

vi.stubGlobal('localStorage', storage);
vi.stubGlobal('document', { documentElement });

beforeEach(() => {
	stored.clear();
	documentElement.dataset = {};
});

describe('readLook', () => {
	it('returns the mascot kept from last time', () => {
		stored.set('hq_mascot', 'tison');

		expect(readLook()).toBe('tison');
	});

	it('falls back to the default mascot when nothing is kept', () => {
		expect(readLook()).toBe(DEFAULT_MASCOT);
	});

	it('falls back to the default mascot when the kept value is not a mascot', () => {
		stored.set('hq_mascot', 'dragon');

		expect(readLook()).toBe(DEFAULT_MASCOT);
	});
});

describe('applyLook', () => {
	it('paints the page with the chosen mascot', () => {
		applyLook('bzou');

		expect(documentElement.dataset.mascot).toBe('bzou');
	});

	it('keeps the chosen mascot for the next visit', () => {
		applyLook('bzou');

		expect(stored.get('hq_mascot')).toBe('bzou');
	});
});
