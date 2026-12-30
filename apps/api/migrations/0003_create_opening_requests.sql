CREATE TABLE `opening_requests` (
	`prefecture_id` text NOT NULL,
	`requested_at` integer NOT NULL,
	`phone_code` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `opening_requests_prefecture_phone_index` ON `opening_requests` (`prefecture_id`,`phone_code`);