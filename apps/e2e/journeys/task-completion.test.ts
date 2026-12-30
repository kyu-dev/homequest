import { expect, test } from '../fixtures.ts';
import { addTask, checkTask, expectPot, expectStreak, openTab, undoFromToast } from '../support/flows.ts';

test('ticking a task fills the pot and starts the streak, and Annuler resets both', async ({
	page,
	household: _household
}) => {
	await addTask(page, 'Sortir les poubelles');
	await openTab(page, 'Accueil');

	await checkTask(page, 'Sortir les poubelles');

	await expect(page.getByRole('status')).toContainText('Sortir les poubelles, +10');
	await expectPot(page, 10);
	await expectStreak(page, 1);
	await expect(page.getByRole('heading', { name: 'Fait aujourd’hui' })).toBeVisible();

	await undoFromToast(page);

	await expectPot(page, 0);
	await expectStreak(page, 0);
	await expect(page.getByRole('heading', { name: 'Encore 1 aujourd’hui' })).toBeVisible();
});

test('a completed task can also be undone from the list of the day', async ({ page, household: _household }) => {
	await addTask(page, 'Sortir les poubelles');
	await openTab(page, 'Accueil');
	await checkTask(page, 'Sortir les poubelles');
	await expectPot(page, 10);

	await page.getByRole('checkbox', { name: 'Annuler « Sortir les poubelles »' }).click();

	await expectPot(page, 0);
	await expectStreak(page, 0);
	await expect(page.getByRole('heading', { name: 'Encore 1 aujourd’hui' })).toBeVisible();
});
