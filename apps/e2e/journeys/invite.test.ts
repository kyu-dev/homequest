import { randomUUID } from 'node:crypto';
import { expect, test } from '../fixtures.ts';
import { openTab } from '../support/flows.ts';

test('inviter quelqu’un depuis le Foyer le fait entrer dans le même foyer', async ({
	page,
	account,
	household,
	inviteeContext
}) => {
	await openTab(page, 'Foyer');
	await page.getByRole('link', { name: /Lou/ }).click();
	await page.getByRole('button', { name: 'Inviter Lou' }).click();
	const link = page.getByText(/http:\/\/localhost:8793\/join\//);
	await expect(link).toBeVisible();
	const url = (await link.textContent()) ?? '';

	const invitee = await inviteeContext.newPage();
	await invitee.goto(url);
	await expect(invitee.getByRole('heading', { name: `${account.name} t’attend dans « ${household} »` })).toBeVisible();
	await invitee.getByLabel('E-mail', { exact: true }).fill(`lou.${randomUUID()}@example.com`);
	await invitee.getByLabel('Mot de passe').fill('mot-de-passe-e2e');
	await invitee.getByRole('button', { name: 'Créer mon compte et rejoindre' }).click();

	await openTab(invitee, 'Foyer');
	await expect(invitee.getByRole('heading', { name: household })).toBeVisible();
	await expect(invitee.getByText(account.name)).toBeVisible();
	await expect(invitee.getByText('Dans la maison')).toBeVisible();

	await page.reload();
	await expect(page.getByRole('heading', { name: 'Lou est dans la maison' })).toBeVisible();

	await openTab(page, 'Foyer');
	await expect(page.getByRole('link', { name: /Lou/ })).toContainText('Dans la maison');
});
