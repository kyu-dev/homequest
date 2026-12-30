import { expect, test } from '../fixtures.ts';
import { openTab } from '../support/flows.ts';

test('tapping a reward opens it to change it, then to delete it', async ({ page, household: _household }) => {
	await page.goto('/rewards/new');
	await page.getByLabel('Quoi ?').fill('Soirée pizza');
	await page.getByRole('button', { name: 'Ajouter la récompense' }).click();
	const card = page.getByRole('article').filter({ hasText: 'Soirée' });

	await card.click({ position: { x: 40, y: 60 } });
	await page.getByLabel('Quoi ?').fill('Soirée sushi');
	await page.getByLabel('Combien de points ?').fill('80');
	await page.getByRole('button', { name: 'Enregistrer' }).click();
	await expect(card).toContainText('Soirée sushi');
	await expect(card).toContainText('encore 80');

	await card.getByRole('button', { name: 'Épingler « Soirée sushi » comme objectif' }).click();
	await expect(card).toContainText('Objectif commun');

	await card.click({ position: { x: 40, y: 60 } });
	await page.getByRole('button', { name: 'Supprimer' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click();
	await expect(page.getByRole('heading', { name: 'Vous économisez pour quoi ?' })).toBeVisible();

	await openTab(page, 'Accueil');
	await expect(page.getByText('Soirée sushi')).toHaveCount(0);
});
