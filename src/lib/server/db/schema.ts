import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const household = sqliteTable('household', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull(),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => new Date())
});
