CREATE TABLE `preferences` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `songs` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`artist` text NOT NULL,
	`chord_pro` text NOT NULL,
	`lyrics` text NOT NULL,
	`original_tonic` text NOT NULL,
	`original_mode` text NOT NULL,
	`is_favorite` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`last_opened_at` integer
);
--> statement-breakpoint
CREATE INDEX `songs_recent_idx` ON `songs` (`last_opened_at`);