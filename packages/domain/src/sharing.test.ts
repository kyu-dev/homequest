import { describe, expect, it } from 'vitest';
import { creditShares, joinNames, participantNames } from './sharing.ts';

const pair = ['alex', 'sam'];

describe('creditShares', () => {
	it('gives everything to the member who ticked a task that is not shared', () => {
		expect(creditShares({ points: 10, shared: false, memberId: 'sam' }, pair)).toEqual([
			{ memberId: 'sam', points: 10 }
		]);
	});

	it('splits a shared task between the participants, whoever ticked it', () => {
		expect(creditShares({ points: 20, shared: true, memberId: 'sam' }, pair)).toEqual([
			{ memberId: 'alex', points: 10 },
			{ memberId: 'sam', points: 10 }
		]);
	});

	it('gives the odd point to the member who ticked', () => {
		expect(creditShares({ points: 5, shared: true, memberId: 'sam' }, pair)).toEqual([
			{ memberId: 'alex', points: 2 },
			{ memberId: 'sam', points: 3 }
		]);
	});

	it('always adds up to the points credited to the pot', () => {
		for (const size of [2, 3, 4, 6]) {
			const members = Array.from({ length: size }, (_, index) => `m${index}`);
			for (const points of [5, 10, 20, 30, 40, 60]) {
				const total = creditShares({ points, shared: true, memberId: 'm1' }, members).reduce(
					(sum, credit) => sum + credit.points,
					0
				);
				expect(total).toBe(points);
			}
		}
	});

	it('shares among every member when the household has more than two', () => {
		const credits = creditShares({ points: 30, shared: true, memberId: 'a' }, ['a', 'b', 'c']);
		expect(credits.map((credit) => credit.points)).toEqual([10, 10, 10]);
	});

	it('falls back to the first member when the one who ticked has left', () => {
		expect(creditShares({ points: 5, shared: true, memberId: null }, pair)).toEqual([
			{ memberId: 'alex', points: 3 },
			{ memberId: 'sam', points: 2 }
		]);
	});

	it('keeps a shared task of a lone member for them', () => {
		expect(creditShares({ points: 10, shared: true, memberId: 'alex' }, ['alex'])).toEqual([
			{ memberId: 'alex', points: 10 }
		]);
	});
});

describe('joinNames', () => {
	it('reads like a sentence', () => {
		expect(joinNames([])).toBe('');
		expect(joinNames(['Alex'])).toBe('Alex');
		expect(joinNames(['Alex', 'Sam'])).toBe('Alex et Sam');
		expect(joinNames(['Alex', 'Sam', 'Robin'])).toBe('Alex, Sam et Robin');
	});
});

describe('participantNames', () => {
	const household = ['Alex', 'Sam'];

	it('names the whole household for a shared task, whoever ticked it', () => {
		expect(participantNames({ shared: true, memberName: 'Sam' }, household)).toEqual(household);
		expect(participantNames({ shared: true, memberName: null }, household)).toEqual(household);
	});

	it('names only the one who ticked a task that is not shared', () => {
		expect(participantNames({ shared: false, memberName: 'Sam' }, household)).toEqual(['Sam']);
	});

	it('names nobody when the one who ticked has left', () => {
		expect(participantNames({ shared: false, memberName: null }, household)).toEqual([]);
	});
});
