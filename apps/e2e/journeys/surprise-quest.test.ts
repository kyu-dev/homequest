import { randomUUID } from 'node:crypto';
import { expect, test } from '../fixtures.ts';
import { startQuest } from '../support/database.ts';
import { addTask, checkTask, expectPot, openHousehold, openTab } from '../support/flows.ts';

test('ticking tasks wins the surprise quest, and undoing one takes its bonus back', async ({
	page,
	account: _account
}) => {
	const householdName = randomUUID();
	await openHousehold(page, { name: householdName });
	for (const title of ['Vaisselle', 'Aspirateur']) await addTask(page, title);
	await startQuest(page, householdName);
	await openTab(page, 'Accueil');

	const quest = page.getByRole('article').filter({ hasText: 'Coup de feu' });
	await expect(quest).toContainText('2 tâches avant');
	await expect(quest).toContainText('Encore 2 h');
	await expect(quest).toContainText('+15');

	await checkTask(page, 'Vaisselle');
	await expect(quest).toContainText('1 sur 2');

	await checkTask(page, 'Aspirateur');
	const celebration = page.getByRole('dialog', { name: 'Coup de feu' });
	await expect(celebration).toContainText('+15 dans la cagnotte');
	await celebration.getByRole('button', { name: 'Quête réussie' }).click();
	await expect(quest).toContainText('Quête réussie, ensemble.');
	await expectPot(page, 35);

	await page.getByRole('checkbox', { name: 'Annuler « Aspirateur »' }).click();
	await expect(quest).toContainText('1 sur 2');
	await expectPot(page, 10);
});

test('the household chooses how often quests come', async ({ page, household: _household }) => {
	await openTab(page, 'Foyer');
	const pace = page.getByRole('radiogroup', { name: 'Rythme des quêtes surprises' });
	await expect(pace.getByRole('radio', { name: 'Normal' })).toBeChecked();

	const saved = page.waitForResponse((response) => response.url().endsWith('/api/quests/pace') && response.ok());
	await pace.getByRole('radio', { name: 'Tranquille' }).check();
	await saved;
	await page.reload();

	await expect(pace.getByRole('radio', { name: 'Tranquille' })).toBeChecked();
});
