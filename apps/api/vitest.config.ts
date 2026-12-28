import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig(async () => ({
	plugins: [
		cloudflareTest({
			config: true,
			miniflare: {
				bindings: {
					SESSION_SECRET: 'integration-tests-session-secret',
					TEST_MIGRATIONS: await readD1Migrations('./migrations')
				}
			}
		})
	],
	test: {
		include: ['src/**/*.test.ts'],
		setupFiles: ['./test/migrate.ts']
	}
}));
