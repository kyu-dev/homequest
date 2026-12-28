import type { D1Database, Fetcher } from '@cloudflare/workers-types';

export type Bindings = {
	DB: D1Database;
	SESSION_SECRET: string;
	ASSETS: Fetcher;
};
