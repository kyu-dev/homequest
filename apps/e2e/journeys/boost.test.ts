import { expect, test } from '../fixtures.ts';
import { addTask, checkTask, expectPot, openTab } from '../support/flows.ts';

test('un bonus double les points de la tâche correspondante', async ({ page, household: _household }) => {
	await addTask(page, 'Nettoyer le plan de travail');
	await openTab(page, 'Cagnotte');
	await page.getByRole('link', { name: 'Bonus', exact: true }).click();
	await page.getByLabel('Quel coup de boost ?').fill('Points doublés');
	await page.getByRole('radiogroup', { name: 'Jour de fin' }).getByRole('radio', { name: 'Demain' }).check();
	await page.getByRole('button', { name: 'Lancer le bonus' }).click();
	await expect(page.getByText('Points doublés')).toBeVisible();

	await openTab(page, 'Accueil');

	await expect(page.getByTitle('Bonus en cours')).toHaveText('×2');

	await checkTask(page, 'Nettoyer le plan de travail');

	await expect(page.getByRole('status')).toContainText('Nettoyer le plan de travail, +20');
	await expectPot(page, 20);
});
