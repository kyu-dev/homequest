import { expect, PHONE_VIEWPORT, test } from '../fixtures.ts';

test.use({ launchOptions: { args: ['--blink-settings=defaultFontSize=20'] } });

test('no screen is wider than the phone when its text is set larger', async ({ page, household: _household }) => {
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

	for (const path of [
		'/',
		'/tasks',
		'/tasks/new',
		'/rewards',
		'/rewards/new',
		'/rewards/boosts/new',
		'/rewards/quests/new',
		'/history',
		'/members',
		'/members/mascot'
	]) {
		await page.goto(path);
		await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toBeVisible();
		await expect(page.locator('html'), path).toHaveJSProperty('scrollWidth', PHONE_VIEWPORT.width);
	}
});
