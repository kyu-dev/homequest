import type { D1Migration } from 'cloudflare:test';
import type { Bindings } from '../src/lib/bindings.ts';

declare global {
	namespace Cloudflare {
		interface Env extends Bindings {
			TEST_MIGRATIONS: D1Migration[];
		}
	}
}
