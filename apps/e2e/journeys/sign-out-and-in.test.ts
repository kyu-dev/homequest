import { expect, test } from '../fixtures.ts';
import { openTab } from '../support/flows.ts';

test('signing out then back in returns to the same household', async ({ page, account, household }) => {
	await openTab(page, 'Foyer');
	await page.getByRole('button', { name: 'Déconnecter cet appareil' }).click();
	await expect(page.getByRole('button', { name: 'Créer un compte', exact: true })).toBeVisible();

	await page.getByRole('button', { name: 'J’ai déjà un compte' }).click();
	await page.getByLabel('E-mail', { exact: true }).fill(account.email);
	await page.getByLabel('Mot de passe').fill(account.password);
	await page.getByRole('button', { name: 'Entrer' }).click();

	await expect(page.getByTitle('Cagnotte commune')).toBeVisible();

	await openTab(page, 'Foyer');

	await expect(page.getByRole('heading', { name: household })).toBeVisible();
	await expect(page.getByRole('heading', { name: account.name })).toBeVisible();
});
