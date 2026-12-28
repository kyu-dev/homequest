import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig(async () => ({
	plugins: [
		cloudflareTest({
			config: true,
			miniflare: {
				bindings: {
					BETTER_AUTH_SECRET: 'integration-tests-better-auth-secret',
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
