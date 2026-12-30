CREATE TABLE `skip_days` (
	`household_id` text NOT NULL,
	`day` text NOT NULL,
	PRIMARY KEY(`household_id`, `day`),
	FOREIGN KEY (`household_id`) REFERENCES `households`(`id`) ON UPDATE no action ON DELETE cascade
);
