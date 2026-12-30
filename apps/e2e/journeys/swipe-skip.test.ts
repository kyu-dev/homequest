import { expect, test } from '../fixtures.ts';
import { addTask, expectPot, openTab, swipeTask, undoFromToast } from '../support/flows.ts';

test('swiping a task right skips it, and Annuler brings it back without touching the points', async ({
	page,
	household: _household
}) => {
	await addTask(page, 'Arroser les plantes');
	await openTab(page, 'Accueil');

	await swipeTask(page, 'Arroser les plantes', 'right');

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » sautée');
	await expect(page.getByRole('heading', { name: 'Rien de prévu aujourd’hui' })).toBeVisible();

	await undoFromToast(page);

	await expect(page.getByRole('heading', { name: 'Encore 1 aujourd’hui' })).toBeVisible();
	await expectPot(page, 0);
});
