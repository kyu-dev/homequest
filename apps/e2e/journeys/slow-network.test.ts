import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures.ts';
import { addTask, checkTask, openTab } from '../support/flows.ts';

async function holdRequests(page: Page, url: string): Promise<() => void> {
	let release = () => {};
	const released = new Promise<void>((resolve) => {
		release = resolve;
	});
	await page.route(url, async (route) => {
		await released;
		await route.continue();
	});
	return release;
}

const checkOf = (page: Page, title: string) => page.getByRole('checkbox', { name: `Marquer « ${title} » comme faite` });

test('ticking two tasks in a row keeps both ticked while they are saved', async ({ page, household: _household }) => {
	for (const title of ['Vaisselle', 'Lessive']) await addTask(page, title);
	await openTab(page, 'Accueil');
	const release = await holdRequests(page, '**/complete');

	await checkTask(page, 'Vaisselle');
	await checkTask(page, 'Lessive');

	await expect(checkOf(page, 'Vaisselle')).toBeChecked();
	await expect(checkOf(page, 'Lessive')).toBeChecked();
	release();
	await expect(page.getByRole('heading', { name: 'Tout est fait' })).toBeVisible();
});

test('a task being skipped never looks ticked', async ({ page, household: _household }) => {
	await addTask(page, 'Vaisselle');
	await openTab(page, 'Accueil');
	const release = await holdRequests(page, '**/skip');

	await page.getByRole('button', { name: 'Actions pour « Vaisselle »' }).click();
	await page.getByRole('button', { name: 'Sauter cette fois' }).click();

	await expect(checkOf(page, 'Vaisselle')).toBeDisabled();
	await expect(checkOf(page, 'Vaisselle')).not.toBeChecked();
	release();
	await expect(page.getByRole('status')).toContainText('« Vaisselle » sautée');
});
