import { expect, test } from '../fixtures.ts';

test('an unknown address shows the not found screen', async ({ page }) => {
	await page.goto('/adresse-inconnue');

	await expect(page.getByRole('heading', { name: 'Rien à cette adresse' })).toBeVisible();

	await page.getByRole('link', { name: 'Retour à l’accueil' }).click();

	await expect(page.getByRole('button', { name: 'Créer un compte' })).toBeVisible();
});
