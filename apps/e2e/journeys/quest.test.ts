import { expect, test } from '../fixtures.ts';
import { expectPot, openTab } from '../support/flows.ts';

test('finir une quête verse son bonus dans la cagnotte', async ({ page, household: _household }) => {
	await openTab(page, 'Cagnotte');
	await page.getByRole('link', { name: 'Quête', exact: true }).click();
	await page.getByLabel('Quel défi ?').fill('Deux lessives');
	const goal = page.getByRole('group', { name: 'Objectif' });
	await goal.getByRole('button', { name: 'Diminuer' }).click();
	await goal.getByRole('button', { name: 'Diminuer' }).click();
	await goal.getByRole('button', { name: 'Diminuer' }).click();
	await page.getByRole('button', { name: 'Lancer la quête' }).click();

	const advance = page.getByRole('button', { name: '1', exact: true });
	await advance.click();
	await expect(page.getByText('1 sur 2')).toBeVisible();
	await advance.click();

	const celebration = page.getByRole('dialog', { name: 'Deux lessives' });
	await expect(celebration).toContainText('+50 dans la cagnotte');
	await celebration.getByRole('button', { name: 'Quête réussie' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);

	await expectPot(page, 50);
	await expect(page.getByRole('heading', { name: 'Quêtes réussies' })).toBeVisible();
	await expect(page.getByText('Deux lessives')).toBeVisible();
});
