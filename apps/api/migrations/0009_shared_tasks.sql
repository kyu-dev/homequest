ALTER TABLE `task_completions` ADD `shared` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `tasks` ADD `shared` integer DEFAULT false NOT NULL;