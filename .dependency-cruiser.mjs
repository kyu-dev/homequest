const TYPE_ONLY = ['type-only', 'type-import'];

/** @type {import('dependency-cruiser').IConfiguration} */
export default {
	forbidden: [
		{
			name: 'domain-is-pure',
			comment: 'packages/domain is plain TypeScript and Zod: no Svelte, Drizzle, Cloudflare or Hono.',
			severity: 'error',
			from: { path: '^packages/domain/src/', pathNot: '\\.test\\.ts$' },
			to: { pathNot: ['^packages/domain/src/', 'node_modules/zod/'] }
		},
		{
			name: 'domain-tests-are-pure',
			comment: 'Domain tests run on the domain alone.',
			severity: 'error',
			from: { path: '^packages/domain/src/.+\\.test\\.ts$' },
			to: { pathNot: ['^packages/domain/src/', 'node_modules/(zod|vitest)/'] }
		},
		{
			name: 'features-are-isolated',
			comment: 'An API feature never reaches into another one. Share through packages/domain or apps/api/src/lib.',
			severity: 'error',
			from: { path: '^apps/api/src/features/([^/]+)/' },
			to: { path: '^apps/api/src/features/', pathNot: '^apps/api/src/features/$1/' }
		},
		{
			name: 'api-stands-alone',
			comment: 'The Worker never imports the app.',
			severity: 'error',
			from: { path: '^apps/api/' },
			to: { path: '^apps/mobile/' }
		},
		{
			name: 'app-knows-only-api-types',
			comment: 'The app sees the Worker through the AppType type, from lib/api only.',
			severity: 'error',
			from: { path: '^apps/mobile/' },
			to: { path: '^apps/api/', dependencyTypesNot: TYPE_ONLY }
		},
		{
			name: 'api-types-stay-in-lib-api',
			comment: 'Only apps/mobile/src/lib/api talks to the Worker.',
			severity: 'error',
			from: { path: '^apps/mobile/', pathNot: '^apps/mobile/src/lib/api/' },
			to: { path: ['^apps/api/', 'node_modules/hono/'] }
		},
		{
			name: 'ui-only-knows-brand',
			comment: 'UI components import brand/ and pure types, never api/, device/ or components/.',
			severity: 'error',
			from: { path: '^apps/mobile/src/lib/ui/' },
			to: { pathNot: ['^apps/mobile/src/lib/(ui|brand)/', 'node_modules/svelte/'], dependencyTypesNot: TYPE_ONLY }
		},
		{
			name: 'ui-never-touches-api-or-device',
			comment: 'Not even for a type.',
			severity: 'error',
			from: { path: '^apps/mobile/src/lib/ui/' },
			to: { path: ['^apps/api/', '^apps/mobile/src/lib/(api|device|components)/'] }
		},
		{
			name: 'brand-is-self-contained',
			comment: 'The visual identity depends on nothing but the domain names.',
			severity: 'error',
			from: { path: '^apps/mobile/src/lib/brand/' },
			to: { pathNot: ['^apps/mobile/src/lib/brand/', '^packages/domain/src/', 'node_modules/svelte/'] }
		},
		{
			name: 'device-is-a-thin-facade',
			comment: 'The device facade (browser APIs) knows nothing about the API or the screens.',
			severity: 'error',
			from: { path: '^apps/mobile/src/lib/device/' },
			to: { path: '^apps/mobile/src/(routes|lib/(api|ui|brand|components))/' }
		},
		{
			name: 'e2e-stands-alone',
			comment: 'End-to-end tests drive the built app over HTTP and import nothing from the other packages.',
			severity: 'error',
			from: { path: '^apps/e2e/' },
			to: { path: '^(packages/domain|apps/(api|mobile))/' }
		},
		{
			name: 'no-cycles',
			severity: 'error',
			from: {},
			to: { circular: true }
		},
		{
			name: 'no-unresolved-import',
			severity: 'error',
			from: {},
			to: { couldNotResolve: true, pathNot: ['^\\$app/', '^cloudflare:', '^\\./\\$types'] }
		}
	],
	options: {
		doNotFollow: { path: 'node_modules' },
		exclude: { path: '(^|/)(build|\\.svelte-kit|\\.cloudflare|\\.wrangler)/' },
		tsPreCompilationDeps: true,
		enhancedResolveOptions: {
			exportsFields: ['exports'],
			conditionNames: ['types', 'svelte', 'import', 'default'],
			extensions: ['.ts', '.svelte', '.js', '.d.ts']
		}
	}
};
