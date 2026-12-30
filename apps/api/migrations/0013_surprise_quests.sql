CREATE TABLE `quest_slots` (
	`household_id` text NOT NULL,
	`day` text NOT NULL,
	`starts_at` integer NOT NULL,
	`ends_by` integer NOT NULL,
	PRIMARY KEY(`household_id`, `day`),
	FOREIGN KEY (`household_id`) REFERENCES `households`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `quest_slots_start_idx` ON `quest_slots` (`starts_at`);--> statement-breakpoint
ALTER TABLE `households` ADD `quest_pace` text DEFAULT 'normal' NOT NULL;--> statement-breakpoint
ALTER TABLE `households` ADD `quests_drawn_until` text;--> statement-breakpoint
ALTER TABLE `quests` ADD `kind` text;--> statement-breakpoint
ALTER TABLE `quests` ADD `room` text;--> statement-breakpoint
ALTER TABLE `quests` ADD `ends_at` integer;--> statement-breakpoint
ALTER TABLE `task_completions` ADD `quest_id` text REFERENCES quests(id);--> statement-breakpoint
CREATE INDEX `task_completions_quest_idx` ON `task_completions` (`quest_id`);