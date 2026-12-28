import type { D1Database } from '@cloudflare/workers-types';
import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema.ts';

export const openDb = (database: D1Database) => drizzle(database, { schema });

export type Db = ReturnType<typeof openDb>;
