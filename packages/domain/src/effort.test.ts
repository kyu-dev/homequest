import { describe, expect, it } from 'vitest';
import { EFFORT_LEVELS, EFFORT_POINTS, effortFromPoints, isEffortPoints } from './effort.ts';

describe('effort levels', () => {
	it('maps each level to its points and French label', () => {
		expect(EFFORT_POINTS).toEqual({ quick: 5, medium: 10, long: 20, heavy: 30 });
		expect(EFFORT_LEVELS.map(({ label }) => label)).toEqual(['Rapide', 'Moyen', 'Long', 'Grosse corvée']);
	});

	it('finds the level of exact points', () => {
		expect(effortFromPoints(5)).toBe('quick');
		expect(effortFromPoints(10)).toBe('medium');
		expect(effortFromPoints(20)).toBe('long');
		expect(effortFromPoints(30)).toBe('heavy');
	});

	it('rounds to the nearest level', () => {
		expect(effortFromPoints(6)).toBe('quick');
		expect(effortFromPoints(7)).toBe('quick');
		expect(effortFromPoints(8)).toBe('medium');
		expect(effortFromPoints(12)).toBe('medium');
		expect(effortFromPoints(14)).toBe('medium');
		expect(effortFromPoints(16)).toBe('long');
		expect(effortFromPoints(22)).toBe('long');
		expect(effortFromPoints(24)).toBe('long');
		expect(effortFromPoints(26)).toBe('heavy');
		expect(effortFromPoints(28)).toBe('heavy');
	});

	it('breaks ties towards the higher level', () => {
		expect(effortFromPoints(7.5)).toBe('medium');
		expect(effortFromPoints(15)).toBe('long');
		expect(effortFromPoints(25)).toBe('heavy');
	});

	it('clamps values outside the levels', () => {
		expect(effortFromPoints(-3)).toBe('quick');
		expect(effortFromPoints(0)).toBe('quick');
		expect(effortFromPoints(1)).toBe('quick');
		expect(effortFromPoints(4)).toBe('quick');
		expect(effortFromPoints(31)).toBe('heavy');
		expect(effortFromPoints(100)).toBe('heavy');
		expect(effortFromPoints(1000)).toBe('heavy');
	});

	it('recognizes only the points of a level', () => {
		expect([5, 10, 20, 30].every(isEffortPoints)).toBe(true);
		expect([0, 1, 7, 15, 25, 31, 100].some(isEffortPoints)).toBe(false);
	});
});
