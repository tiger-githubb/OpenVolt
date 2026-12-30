CREATE TABLE `reports` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`zone_id` text NOT NULL,
	`answer` text NOT NULL,
	`observed_at` integer NOT NULL,
	`received_at` integer NOT NULL,
	`consideration` text NOT NULL,
	`hidden_at` integer,
	`phone_code` text,
	`submission_id` text,
	`replaces_id` integer,
	FOREIGN KEY (`replaces_id`) REFERENCES `reports`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reports_submission_id_unique` ON `reports` (`submission_id`);--> statement-breakpoint
CREATE INDEX `reports_zone_observed_index` ON `reports` (`zone_id`,`observed_at`);--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`reports_suspended` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `zone_statuses` (
	`zone_id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL
);
