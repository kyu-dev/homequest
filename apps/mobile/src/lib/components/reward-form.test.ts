import { describe, expect, it } from 'vitest';
import { readRewardForm } from './reward-form.ts';

const formWith = (fields: Record<string, string>) => {
	const form = new FormData();
	for (const [name, value] of Object.entries(fields)) form.append(name, value);
	return form;
};

describe('readRewardForm', () => {
	it('reads every field of a reward', () => {
		const form = formWith({
			title: 'Soirée pizza',
			icon: 'pizza',
			costPoints: '120'
		});

		expect(readRewardForm(form)).toEqual({
			title: 'Soirée pizza',
			icon: 'pizza',
			costPoints: 120
		});
	});

	it('reads the cost as a number of points, not text', () => {
		const form = formWith({ costPoints: '50' });

		expect(readRewardForm(form).costPoints).toBe(50);
	});
});
