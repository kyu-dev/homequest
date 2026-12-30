import { expect, test } from '../fixtures.ts';
import { addTask, checkTask, expectPot, openTab } from '../support/flows.ts';

test('unlocking a reward spends the pot, removes it and writes it in the journal', async ({
	page,
	household: _household
}) => {
	await addTask(page, 'Passer l’aspirateur');
	await openTab(page, 'Accueil');
	await checkTask(page, 'Passer l’aspirateur');
	await expectPot(page, 10);

	await openTab(page, 'Cagnotte');
	await page.getByRole('link', { name: 'Créer une récompense' }).click();
	await page.getByLabel('Quoi ?').fill('Soirée pizza');
	await page.getByLabel('Combien de points ?').fill('10');
	await page.getByRole('button', { name: 'Ajouter la récompense' }).click();
	await page.getByRole('button', { name: 'Débloquer pour 10' }).click();

	const celebration = page.getByRole('dialog', { name: 'Soirée pizza' });
	await expect(celebration).toContainText('10 dépensés, reste 0');
	await celebration.getByRole('button', { name: 'On en profite' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);

	await expectPot(page, 0);
	await expect(page.getByRole('heading', { name: 'Vous économisez pour quoi ?' })).toBeVisible();

	await openTab(page, 'Journal');

	await expect(page.getByText('Soirée pizza')).toBeVisible();
	await expect(page.getByText('−10', { exact: true })).toBeVisible();
});
