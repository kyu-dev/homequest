import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'homequest',
		compatibilityDate: '2026-12-01',
		env: {
			DB: bindings.d1({
				name: 'homequest-db',
				id: '88c06f36-e0d2-4031-91db-3120289f7a71'
			}),
			SESSION_SECRET: bindings.secret()
		}
	}
});
