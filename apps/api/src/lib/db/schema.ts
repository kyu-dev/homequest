import {
	index,
	integer,
	primaryKey,
	sqliteTable,
	text,
	uniqueIndex,
	type AnySQLiteColumn
} from 'drizzle-orm/sqlite-core';
import {
	DEFAULT_MASCOT,
	DEFAULT_QUEST_PACE,
	mascotNames,
	questKinds,
	questPaces,
	recurrenceTypes
} from '@homequest/domain';

const id = () =>
	text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
	integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date());

export const user = sqliteTable(
	'user',
	{
		id: text('id').primaryKey(),
		name: text('name').notNull(),
		email: text('email').notNull(),
		emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
		image: text('image'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [uniqueIndex('user_email_idx').on(table.email)]
);

export const session = sqliteTable(
	'session',
	{
		id: text('id').primaryKey(),
		expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
		token: text('token').notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
		ipAddress: text('ip_address'),
		userAgent: text('user_agent'),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' })
	},
	(table) => [uniqueIndex('session_token_idx').on(table.token), index('session_user_idx').on(table.userId)]
);

export const account = sqliteTable(
	'account',
	{
		id: text('id').primaryKey(),
		accountId: text('account_id').notNull(),
		providerId: text('provider_id').notNull(),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		accessToken: text('access_token'),
		refreshToken: text('refresh_token'),
		idToken: text('id_token'),
		accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp_ms' }),
		refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp_ms' }),
		scope: text('scope'),
		password: text('password'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [index('account_user_idx').on(table.userId)]
);

export const verification = sqliteTable(
	'verification',
	{
		id: text('id').primaryKey(),
		identifier: text('identifier').notNull(),
		value: text('value').notNull(),
		expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
		createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [index('verification_identifier_idx').on(table.identifier)]
);

export const households = sqliteTable(
	'households',
	{
		id: id(),
		name: text('name').notNull(),
		nameKey: text('name_key').notNull(),
		passphraseHash: text('passphrase_hash')
			.notNull()
			.$defaultFn(() => ''),
		timezone: text('timezone').notNull().default('UTC'),
		pointsBalance: integer('points_balance').notNull().default(0),
		streakCount: integer('streak_count').notNull().default(0),
		lastActivityDate: text('last_activity_date'),
		questPace: text('quest_pace', { enum: questPaces }).notNull().default(DEFAULT_QUEST_PACE),
		questsDrawnUntil: text('quests_drawn_until'),
		createdAt: createdAt()
	},
	(table) => [uniqueIndex('households_name_key_idx').on(table.nameKey)]
);

export const members = sqliteTable(
	'members',
	{
		id: id(),
		householdId: text('household_id')
			.notNull()
			.references(() => households.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		mascot: text('mascot', { enum: mascotNames }).notNull().default(DEFAULT_MASCOT),
		avatarEmoji: text('avatar_emoji')
			.notNull()
			.$defaultFn(() => ''),
		color: text('color').notNull(),
		userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
		createdAt: createdAt()
	},
	(table) => [index('members_household_idx').on(table.householdId), uniqueIndex('members_user_idx').on(table.userId)]
);

export const passkeys = sqliteTable(
	'passkeys',
	{
		id: text('id').primaryKey(),
		memberId: text('member_id')
			.notNull()
			.references(() => members.id, { onDelete: 'cascade' }),
		publicKey: text('public_key').notNull(),
		counter: integer('counter').notNull(),
		transportsJson: text('transports_json').notNull().default('[]'),
		linkedByMemberId: text('linked_by_member_id').references(() => members.id, { onDelete: 'set null' }),
		needsReview: integer('needs_review', { mode: 'boolean' }).notNull().default(false),
		createdAt: createdAt()
	},
	(table) => [index('passkeys_member_idx').on(table.memberId)]
);

export const invites = sqliteTable(
	'invites',
	{
		id: id(),
		memberId: text('member_id')
			.notNull()
			.references(() => members.id, { onDelete: 'cascade' }),
		createdByMemberId: text('created_by_member_id')
			.notNull()
			.references(() => members.id, { onDelete: 'cascade' }),
		tokenHash: text('token_hash').notNull(),
		expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
		createdAt: createdAt()
	},
	(table) => [uniqueIndex('invites_token_hash_idx').on(table.tokenHash), index('invites_member_idx').on(table.memberId)]
);

export const tasks = sqliteTable(
	'tasks',
	{
		id: id(),
		householdId: text('household_id')
			.notNull()
			.references(() => households.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		room: text('room').notNull(),
		icon: text('icon_emoji').notNull(),
		points: integer('points').notNull(),
		recurrenceType: text('recurrence_type', { enum: recurrenceTypes }).notNull(),
		recurrenceInterval: integer('recurrence_interval').notNull().default(1),
		recurrenceDaysJson: text('recurrence_days_json').notNull().default('[]'),
		nextDueOn: text('next_due_on').notNull(),
		active: integer('active', { mode: 'boolean' }).notNull().default(true),
		shared: integer('shared', { mode: 'boolean' }).notNull().default(false),
		skippedFromOn: text('skipped_from_on'),
		skippedAt: integer('skipped_at', { mode: 'timestamp_ms' }),
		deletedAt: integer('deleted_at', { mode: 'timestamp_ms' }),
		createdAt: createdAt()
	},
	(table) => [index('tasks_household_idx').on(table.householdId, table.active, table.nextDueOn)]
);

export const taskCompletions = sqliteTable(
	'task_completions',
	{
		id: id(),
		householdId: text('household_id')
			.notNull()
			.references(() => households.id, { onDelete: 'cascade' }),
		taskId: text('task_id')
			.notNull()
			.references(() => tasks.id, { onDelete: 'cascade' }),
		memberId: text('member_id').references(() => members.id, { onDelete: 'set null' }),
		pointsAwarded: integer('points_awarded').notNull(),
		shared: integer('shared', { mode: 'boolean' }).notNull().default(false),
		completedOn: text('completed_on').notNull(),
		previousDueOn: text('previous_due_on').notNull(),
		questId: text('quest_id').references((): AnySQLiteColumn => quests.id, { onDelete: 'set null' }),
		completedAt: integer('completed_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => [
		index('task_completions_household_idx').on(table.householdId, table.completedAt),
		index('task_completions_task_idx').on(table.taskId, table.completedAt),
		index('task_completions_quest_idx').on(table.questId)
	]
);

export const skipDays = sqliteTable(
	'skip_days',
	{
		householdId: text('household_id')
			.notNull()
			.references(() => households.id, { onDelete: 'cascade' }),
		day: text('day').notNull()
	},
	(table) => [primaryKey({ columns: [table.householdId, table.day] })]
);

const questStatuses = ['active', 'completed'] as const;

export const quests = sqliteTable(
	'quests',
	{
		id: id(),
		householdId: text('household_id')
			.notNull()
			.references(() => households.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		description: text('description').notNull().default(''),
		icon: text('icon_emoji').notNull(),
		targetCount: integer('target_count').notNull(),
		currentCount: integer('current_count').notNull().default(0),
		bonusPoints: integer('bonus_points').notNull(),
		kind: text('kind', { enum: questKinds }),
		room: text('room'),
		endsAt: integer('ends_at', { mode: 'timestamp_ms' }),
		status: text('status', { enum: questStatuses }).notNull().default('active'),
		createdAt: createdAt(),
		completedAt: integer('completed_at', { mode: 'timestamp_ms' })
	},
	(table) => [index('quests_household_idx').on(table.householdId, table.status)]
);

export const questSlots = sqliteTable(
	'quest_slots',
	{
		householdId: text('household_id')
			.notNull()
			.references(() => households.id, { onDelete: 'cascade' }),
		day: text('day').notNull(),
		startsAt: integer('starts_at', { mode: 'timestamp_ms' }).notNull(),
		endsBy: integer('ends_by', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [
		primaryKey({ columns: [table.householdId, table.day] }),
		index('quest_slots_start_idx').on(table.startsAt)
	]
);

export const rewards = sqliteTable(
	'rewards',
	{
		id: id(),
		householdId: text('household_id')
			.notNull()
			.references(() => households.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		description: text('description').notNull().default(''),
		icon: text('icon_emoji').notNull(),
		costPoints: integer('cost_points').notNull(),
		pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false),
		deletedAt: integer('deleted_at', { mode: 'timestamp_ms' }),
		createdAt: createdAt()
	},
	(table) => [index('rewards_household_idx').on(table.householdId)]
);

export const rewardRedemptions = sqliteTable(
	'reward_redemptions',
	{
		id: id(),
		householdId: text('household_id')
			.notNull()
			.references(() => households.id, { onDelete: 'cascade' }),
		rewardId: text('reward_id')
			.notNull()
			.references(() => rewards.id, { onDelete: 'cascade' }),
		memberId: text('member_id').references(() => members.id, { onDelete: 'set null' }),
		pointsSpent: integer('points_spent').notNull(),
		redeemedAt: integer('redeemed_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => [index('reward_redemptions_household_idx').on(table.householdId, table.redeemedAt)]
);

export type Household = typeof households.$inferSelect;
export type Member = typeof members.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type Reward = typeof rewards.$inferSelect;
