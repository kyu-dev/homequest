import { defineConfig } from '@playwright/test';
import { E2E_ORIGIN, HOUSEHOLD_LOCALE, HOUSEHOLD_TIMEZONE, PHONE_VIEWPORT } from './fixtures.ts';

export default defineConfig({
	testDir: './journeys',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: 0,
	...(process.env.CI ? { workers: 2 } : {}),
	reporter: [['list']],
	use: {
		baseURL: E2E_ORIGIN,
		browserName: 'chromium',
		viewport: PHONE_VIEWPORT,
		timezoneId: HOUSEHOLD_TIMEZONE,
		locale: HOUSEHOLD_LOCALE,
		trace: 'retain-on-failure'
	},
	webServer: {
		command: 'node server.mjs',
		url: E2E_ORIGIN,
		reuseExistingServer: false,
		timeout: 120_000
	}
});
