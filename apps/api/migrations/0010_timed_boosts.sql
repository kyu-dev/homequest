CREATE TABLE `boosts` (
	`id` text PRIMARY KEY NOT NULL,
	`household_id` text NOT NULL,
	`title` text NOT NULL,
	`icon_emoji` text NOT NULL,
	`multiplier` integer NOT NULL,
	`room` text,
	`ends_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`household_id`) REFERENCES `households`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `boosts_household_idx` ON `boosts` (`household_id`,`ends_at`);--> statement-breakpoint
ALTER TABLE `task_completions` ADD `multiplier` integer DEFAULT 1 NOT NULL;