import { expect, type Page } from '@playwright/test';

export type Account = { name: string; email: string; password: string };
export type Tab = 'Accueil' | 'Tâches' | 'Cagnotte' | 'Journal' | 'Foyer';

export async function signUp(page: Page, account: Account): Promise<void> {
	await page.goto('/welcome');
	await page.getByRole('button', { name: 'Créer un compte' }).click();
	await page.getByLabel('Ton prénom').fill(account.name);
	await page.getByLabel('E-mail', { exact: true }).fill(account.email);
	await page.getByLabel('Mot de passe').fill(account.password);
	await page.getByRole('button', { name: 'Créer mon compte' }).click();
	await expect(page.getByRole('heading', { name: 'Notre foyer' })).toBeVisible();
}

export async function openHousehold(page: Page, household: { name: string; otherNames?: string[] }): Promise<void> {
	await page.getByLabel('Nom du foyer').fill(household.name);
	for (const [index, name] of (household.otherNames ?? []).entries()) {
		await page.getByLabel(`Prénom ${index + 2}`).fill(name);
	}
	await page.getByRole('button', { name: 'Ouvrir la maison' }).click();
	await expect(page.getByTitle('Cagnotte commune')).toBeVisible();
}

export async function openTab(page: Page, tab: Tab): Promise<void> {
	await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: tab }).click();
}

export async function addTask(page: Page, title: string): Promise<void> {
	await page.goto('/tasks/new');
	await page.getByLabel('Quoi ?').fill(title);
	await page.getByRole('button', { name: 'Ajouter au foyer' }).click();
	await expect(page.getByRole('heading', { name: 'Tâches', exact: true })).toBeVisible();
}

export async function addReward(page: Page, title: string, cost: number): Promise<void> {
	await page.goto('/rewards/new');
	await page.getByLabel('Quoi ?').fill(title);
	await page.getByLabel('Combien de points ?').fill(String(cost));
	await page.getByRole('button', { name: 'Ajouter la récompense' }).click();
	await expect(page.getByRole('link', { name: title })).toBeVisible();
}

export async function checkTask(page: Page, title: string): Promise<void> {
	await page.getByRole('checkbox', { name: `Marquer « ${title} » comme faite` }).click();
}

export async function undoFromToast(page: Page): Promise<void> {
	await page.getByRole('status').getByRole('button', { name: 'Annuler' }).click();
}

export async function expectPot(page: Page, points: number): Promise<void> {
	await expect(page.getByTitle('Cagnotte commune')).toHaveText(String(points));
}

export async function expectStreak(page: Page, days: number): Promise<void> {
	await expect(page.getByTitle('Série du foyer')).toHaveText(String(days));
}

export async function dragTask(page: Page, title: string, direction: 'left' | 'right'): Promise<void> {
	const check = page.getByRole('checkbox', { name: `Marquer « ${title} » comme faite` });
	const box = await check.boundingBox();
	if (!box) throw new Error(`The task « ${title} » is not visible.`);
	const y = box.y + box.height / 2;
	const startX = direction === 'right' ? box.x - 200 : box.x - 40;
	const endX = direction === 'right' ? startX + 160 : startX - 160;
	await page.mouse.move(startX, y);
	await page.mouse.down();
	await page.mouse.move(endX, y, { steps: 12 });
}

export async function swipeTask(page: Page, title: string, direction: 'left' | 'right'): Promise<void> {
	await dragTask(page, title, direction);
	await page.mouse.up();
}
