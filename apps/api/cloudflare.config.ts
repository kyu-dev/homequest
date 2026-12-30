import { bindings, defineConfig, triggers } from 'cf/config';

const environments = {
	production: {
		workerName: 'homequest',
		databaseName: 'homequest-db',
		databaseId: '88c06f36-e0d2-4031-91db-3120289f7a71',
		url: 'https://homequest.kyufondation.workers.dev'
	},
	staging: {
		workerName: 'homequest-staging',
		databaseName: 'homequest-db-staging',
		databaseId: '30834f6f-97bd-492c-8261-fe23b9ee6b94',
		url: 'https://homequest-staging.kyufondation.workers.dev'
	}
};

export default defineConfig(({ mode }) => {
	const environment = mode === 'staging' ? environments.staging : environments.production;

	return {
		worker: {
			name: environment.workerName,
			entrypoint: './src/index.ts',
			compatibilityDate: '2026-12-01',
			compatibilityFlags: ['nodejs_compat'],
			workersDev: true,
			previewUrls: false,
			triggers: [triggers.scheduled({ schedule: '*/15 * * * *' })],
			env: {
				DB: bindings.d1({ name: environment.databaseName, id: environment.databaseId }),
				BETTER_AUTH_URL: bindings.text(environment.url),
				BETTER_AUTH_SECRET: bindings.secret(),
				ASSETS: bindings.assets()
			}
		}
	};
});
