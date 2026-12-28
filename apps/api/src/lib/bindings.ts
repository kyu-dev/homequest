import type { D1Database, Fetcher } from '@cloudflare/workers-types';

export type Bindings = {
	DB: D1Database;
	BETTER_AUTH_SECRET: string;
	BETTER_AUTH_URL?: string;
	ASSETS: Fetcher;
};
