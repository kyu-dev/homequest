import { expect, test } from '../fixtures.ts';
import { addTask, openTab, undoFromToast } from '../support/flows.ts';

test('the Plus d’actions menu skips a task and makes it a task for two, each reverted by Annuler', async ({
	page,
	household: _household
}) => {
	await addTask(page, 'Arroser les plantes');
	await openTab(page, 'Accueil');
	const more = page.getByRole('button', { name: 'Plus d’actions pour « Arroser les plantes »' });
	const sheet = page.getByRole('dialog');

	await more.click();
	await sheet.getByRole('button', { name: 'Sauter cette fois' }).click();

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » sautée');

	await undoFromToast(page);

	await expect(page.getByRole('heading', { name: 'Encore 1 aujourd’hui' })).toBeVisible();

	await more.click();
	await sheet.getByRole('button', { name: 'Faire à deux' }).click();

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » est maintenant à deux');

	await undoFromToast(page);

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » n’est plus à deux');
	await expect(page.getByText('Tous les jours, à deux')).toHaveCount(0);
});
