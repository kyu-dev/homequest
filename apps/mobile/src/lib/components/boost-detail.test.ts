import { describe, expect, it } from 'vitest';
import { boostDetail } from './boost-detail.ts';

const TODAY = '2026-06-10';
const PARIS = 'Europe/Paris';

describe('boostDetail', () => {
	it('says whole house and the end time for a boost ending today', () => {
		const boost = { room: null, endsAt: Date.UTC(2026, 5, 10, 16, 0) };

		const detail = boostDetail(boost, TODAY, PARIS);

		expect(detail).toBe('Toute la maison, jusqu’à 18:00');
	});

	it('names the room the boost applies to', () => {
		const boost = { room: 'Cuisine', endsAt: Date.UTC(2026, 5, 10, 16, 0) };

		const detail = boostDetail(boost, TODAY, PARIS);

		expect(detail).toBe('Cuisine, jusqu’à 18:00');
	});

	it('says tomorrow when the boost ends the next day', () => {
		const boost = { room: null, endsAt: Date.UTC(2026, 5, 11, 16, 0) };

		const detail = boostDetail(boost, TODAY, PARIS);

		expect(detail).toBe('Toute la maison, jusqu’à demain, 18:00');
	});

	it('names the day when the boost ends later in the week', () => {
		const boost = { room: null, endsAt: Date.UTC(2026, 5, 13, 16, 0) };

		const detail = boostDetail(boost, TODAY, PARIS);

		expect(detail).toBe('Toute la maison, jusqu’à sam. 13 juin, 18:00');
	});

	it('reads the end in the household time zone, even past midnight UTC', () => {
		const boost = { room: null, endsAt: Date.UTC(2026, 5, 10, 22, 30) };

		const detail = boostDetail(boost, TODAY, PARIS);

		expect(detail).toBe('Toute la maison, jusqu’à demain, 00:30');
	});
});
