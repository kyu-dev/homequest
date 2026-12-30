import { expect, test } from '../fixtures.ts';
import { expectPot, expectStreak, openTab } from '../support/flows.ts';

test('a new account opens a household whose pot and streak start at zero', async ({ page, account, household }) => {
	await expectPot(page, 0);
	await expectStreak(page, 0);

	await openTab(page, 'Foyer');

	await expect(page.getByRole('heading', { name: household })).toBeVisible();
	await expect(page.getByRole('heading', { name: account.name })).toBeVisible();
	await expect(page.getByText('Lou')).toBeVisible();
});
