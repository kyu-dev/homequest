import { expect, test } from '../fixtures.ts';
import { addTask, dragTask, expectPot, openTab, swipeTask, undoFromToast } from '../support/flows.ts';

test('swiping a task right skips it, and Annuler brings it back without touching the points', async ({
	page,
	household: _household
}) => {
	await addTask(page, 'Arroser les plantes');
	await openTab(page, 'Accueil');

	await swipeTask(page, 'Arroser les plantes', 'right');

	await expect(page.getByRole('status')).toContainText('« Arroser les plantes » sautée');
	await expect(page.getByRole('heading', { name: 'Rien de prévu aujourd’hui' })).toBeVisible();

	await undoFromToast(page);

	await expect(page.getByRole('heading', { name: 'Encore 1 aujourd’hui' })).toBeVisible();
	await expectPot(page, 0);
});

test('a task stays level with the panel behind it while it is swiped', async ({ page, household: _household }) => {
	await addTask(page, 'Arroser les plantes');
	await openTab(page, 'Accueil');
	const card = page.getByRole('article').filter({ hasText: 'Arroser les plantes' });

	for (const { direction, label } of [
		{ direction: 'right', label: 'Sauter' },
		{ direction: 'left', label: 'À deux' }
	] as const) {
		await dragTask(page, 'Arroser les plantes', direction);
		const panel = page.getByText(label, { exact: true }).locator('..');
		await expect(panel).toHaveCSS('opacity', '1');

		const [cardBox, panelBox] = [await card.boundingBox(), await panel.boundingBox()];
		expect(cardBox?.y, direction).toBe(panelBox?.y);

		await page.reload();
		await page.mouse.up();
	}
});
