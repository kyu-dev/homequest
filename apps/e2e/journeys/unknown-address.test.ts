import { expect, test } from '../fixtures.ts';

test('une adresse inconnue montre l’écran rien à cette adresse', async ({ page }) => {
	await page.goto('/adresse-inconnue');

	await expect(page.getByRole('heading', { name: 'Rien à cette adresse' })).toBeVisible();

	await page.getByRole('link', { name: 'Retour à l’accueil' }).click();

	await expect(page.getByRole('button', { name: 'Créer un compte' })).toBeVisible();
});
