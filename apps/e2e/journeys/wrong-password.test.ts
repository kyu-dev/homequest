import { expect, test } from '../fixtures.ts';
import { openTab } from '../support/flows.ts';

test('un mauvais mot de passe affiche le message d’erreur', async ({ page, account, household: _household }) => {
	await openTab(page, 'Foyer');
	await page.getByRole('button', { name: 'Déconnecter cet appareil' }).click();
	await page.getByRole('button', { name: 'J’ai déjà un compte' }).click();
	await page.getByLabel('E-mail', { exact: true }).fill(account.email);
	await page.getByLabel('Mot de passe').fill('mauvais-mot-de-passe');

	await page.getByRole('button', { name: 'Entrer' }).click();

	await expect(page.getByRole('alert')).toContainText('E-mail ou mot de passe incorrect.');
});
