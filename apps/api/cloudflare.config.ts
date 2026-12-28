import { bindings, defineConfig } from 'cf/config';

const environments = {
	production: {
		workerName: 'homequest',
		databaseName: 'homequest-db',
		databaseId: '88c06f36-e0d2-4031-91db-3120289f7a71'
	},
	staging: {
		workerName: 'homequest-staging',
		databaseName: 'homequest-db-staging',
		databaseId: '30834f6f-97bd-492c-8261-fe23b9ee6b94'
	}
};

export default defineConfig(({ mode }) => {
	const environment = mode === 'staging' ? environments.staging : environments.production;

	return {
		worker: {
			name: environment.workerName,
			entrypoint: './src/index.ts',
			compatibilityDate: '2026-12-01',
			workersDev: true,
			previewUrls: false,
			assets: {
				notFoundHandling: 'single-page-application',
				runWorkerFirst: ['/api/*', '/join/*']
			},
			env: {
				DB: bindings.d1({ name: environment.databaseName, id: environment.databaseId }),
				SESSION_SECRET: bindings.secret(),
				ASSETS: bindings.assets()
			}
		}
	};
});
