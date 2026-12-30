import { expect, test as base, type BrowserContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { openHousehold, signUp, type Account } from './support/flows.ts';

export const E2E_ORIGIN = 'http://localhost:8793';
export const PHONE_VIEWPORT = { width: 390, height: 844 };
export const HOUSEHOLD_TIMEZONE = 'UTC';
export const HOUSEHOLD_LOCALE = 'fr-FR';

const HOUSEHOLD_NAME = 'La cabane';
const OTHER_MEMBER_NAME = 'Lou';

function uniqueClientAddress(): string {
	const octet = () => 1 + Math.floor(Math.random() * 254);
	return `10.${octet()}.${octet()}.${octet()}`;
}

export const test = base.extend<{
	clientAddress: void;
	account: Account;
	household: string;
	inviteeContext: BrowserContext;
}>({
	clientAddress: [
		async ({ context }, use) => {
			await context.setExtraHTTPHeaders({ 'CF-Connecting-IP': uniqueClientAddress() });
			await use();
		},
		{ auto: true }
	],
	account: async ({ page }, use) => {
		const account = {
			name: 'Camille',
			email: `camille.${randomUUID()}@example.com`,
			password: 'mot-de-passe-e2e'
		};
		await signUp(page, account);
		await use(account);
	},
	household: async ({ page, account: _account }, use) => {
		await openHousehold(page, { name: HOUSEHOLD_NAME, otherNames: [OTHER_MEMBER_NAME] });
		await use(HOUSEHOLD_NAME);
	},
	inviteeContext: async ({ browser }, use) => {
		const context = await browser.newContext({
			baseURL: E2E_ORIGIN,
			viewport: PHONE_VIEWPORT,
			timezoneId: HOUSEHOLD_TIMEZONE,
			locale: HOUSEHOLD_LOCALE,
			extraHTTPHeaders: { 'CF-Connecting-IP': uniqueClientAddress() }
		});
		await use(context);
		await context.close();
	}
});

export { expect };
