import { expect, test } from '../fixtures.ts';
import { addReward, checkTask, openTab } from '../support/flows.ts';

const SMALL_PHONE = { width: 360, height: 740 };

const hiddenWidth = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;

test.use({ viewport: SMALL_PHONE, launchOptions: { args: ['--blink-settings=defaultFontSize=28'] } });

test('no screen is wider than the phone when its text is set much larger', async ({ page, household: _household }) => {
	for (const [title, room] of [
		['Lessive', 'Linge'],
		['Vaisselle', 'Cuisine']
	] as const) {
		await page.goto('/tasks/new');
		await page.getByLabel('Quoi ?').fill(title);
		await page.getByRole('button', { name: room, exact: true }).click();
		await page.getByRole('button', { name: 'Ajouter au foyer' }).click();
		await expect(page.getByRole('link', { name: title })).toBeVisible();
	}

	await openTab(page, 'Accueil');
	await checkTask(page, 'Lessive');
	await addReward(page, 'Soirée pizza', 10);
	await addReward(page, 'Week-end surprise', 600);

	for (const path of [
		'/',
		'/tasks',
		'/tasks/new',
		'/rewards',
		'/rewards/new',
		'/history',
		'/members',
		'/members/mascot'
	]) {
		await page.goto(path);
		await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible();
		await expect.poll(() => page.evaluate(hiddenWidth), path).toBe(0);
	}
});
