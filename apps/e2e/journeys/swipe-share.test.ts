import { expect, test } from '../fixtures.ts';
import { addTask, openTab, swipeTask, undoFromToast } from '../support/flows.ts';

test('glisser une tâche vers la gauche la met à deux, Annuler l’en retire', async ({ page, household: _household }) => {
	await addTask(page, 'Arroser les plantes');
	await openTab(page, 'Accueil');

	await swipeTask(page, 'Arroser les plantes', 'left');

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » est maintenant à deux');
	await expect(page.getByText('Tous les jours, à deux')).toBeVisible();

	await undoFromToast(page);

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » n’est plus à deux');
	await expect(page.getByText('Tous les jours, à deux')).toHaveCount(0);
});
