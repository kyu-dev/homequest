import { expect, test } from '../fixtures.ts';
import { addTask, openTab, undoFromToast } from '../support/flows.ts';

test('tapping a task opens its actions to skip it or make it a task for two, each reverted by Annuler', async ({
	page,
	household: _household
}) => {
	await addTask(page, 'Arroser les plantes');
	await openTab(page, 'Accueil');
	const row = page.getByRole('button', { name: 'Actions pour « Arroser les plantes »' });
	const sheet = page.getByRole('dialog');

	await row.click();
	await sheet.getByRole('button', { name: 'Sauter cette fois' }).click();

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » sautée');

	await undoFromToast(page);

	await expect(page.getByRole('heading', { name: 'Encore 1 aujourd’hui' })).toBeVisible();

	await row.click();
	await sheet.getByRole('button', { name: 'Faire à deux' }).click();

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » est maintenant à deux');

	await undoFromToast(page);

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » n’est plus à deux');
	await expect(page.getByText('Tous les jours, à deux')).toHaveCount(0);
});
