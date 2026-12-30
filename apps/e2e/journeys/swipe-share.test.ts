import { expect, test } from '../fixtures.ts';
import { addTask, openTab, swipeTask, undoFromToast } from '../support/flows.ts';

test('swiping a task left makes it a task for two, and Annuler reverts it', async ({ page, household: _household }) => {
	await addTask(page, 'Arroser les plantes');
	await openTab(page, 'Accueil');

	await swipeTask(page, 'Arroser les plantes', 'left');

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » est maintenant à deux');
	await expect(page.getByText('Tous les jours, à deux')).toBeVisible();

	await undoFromToast(page);

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » n’est plus à deux');
	await expect(page.getByText('Tous les jours, à deux')).toHaveCount(0);
});
