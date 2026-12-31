import { expect, test } from '../fixtures.ts';
import { addReward, addTask, checkTask, expectPot, openTab } from '../support/flows.ts';

test('unlocking a reward spends the pot, removes it and writes it in the journal', async ({
	page,
	household: _household
}) => {
	await addTask(page, 'Passer l’aspirateur');
	await openTab(page, 'Accueil');
	await checkTask(page, 'Passer l’aspirateur');
	await expectPot(page, 10);

	await addReward(page, 'Soirée pizza', 10);
	await page.getByRole('button', { name: 'Débloquer pour 10' }).click();

	const celebration = page.getByRole('dialog', { name: 'Soirée pizza' });
	await expect(celebration).toContainText('10 dépensés, reste 0');
	const enjoy = celebration.getByRole('button', { name: 'On en profite' });
	await expect(enjoy).toBeFocused();
	await enjoy.click();
	await expect(page.getByRole('dialog')).toHaveCount(0);

	await expectPot(page, 0);
	await expect(page.getByRole('heading', { name: 'Vous économisez pour quoi ?' })).toBeVisible();

	await openTab(page, 'Journal');

	await expect(page.getByText('Soirée pizza')).toBeVisible();
	await expect(page.getByText('−10', { exact: true })).toBeVisible();
});

test('undoing a task whose points are spent is refused in plain sight', async ({ page, household: _household }) => {
	await addTask(page, 'Passer l’aspirateur');
	await openTab(page, 'Accueil');
	await checkTask(page, 'Passer l’aspirateur');
	await expectPot(page, 10);
	await addReward(page, 'Soirée pizza', 10);
	await page.getByRole('button', { name: 'Débloquer pour 10' }).click();
	await page.getByRole('button', { name: 'On en profite' }).click();
	await openTab(page, 'Accueil');

	const done = page.getByRole('checkbox', { name: 'Annuler « Passer l’aspirateur »' });
	await done.click();

	const refusal = page.getByRole('status').filter({ hasText: 'Ces points sont déjà dépensés.' });
	await expect(refusal).toBeInViewport();
	await expect(refusal.getByRole('button')).toHaveCount(0);
	await expect(done).toBeChecked();
});

test('the pot is up to date when its tab opens, even if the points come from another screen', async ({
	page,
	context,
	household: _household
}) => {
	await addTask(page, 'Passer l’aspirateur');
	await openTab(page, 'Accueil');
	await expectPot(page, 0);
	const otherScreen = await context.newPage();
	await otherScreen.goto('/');
	await checkTask(otherScreen, 'Passer l’aspirateur');
	await expectPot(otherScreen, 10);

	await openTab(page, 'Cagnotte');

	await expectPot(page, 10);
});
