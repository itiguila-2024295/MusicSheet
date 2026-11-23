CREATE TABLE `setlist_items` (
	`id` text PRIMARY KEY NOT NULL,
	`setlist_id` text NOT NULL,
	`song_id` text NOT NULL,
	`position` integer NOT NULL,
	`sounding_tonic` text,
	`sounding_mode` text,
	`capo_offset` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`setlist_id`) REFERENCES `setlists`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`song_id`) REFERENCES `songs`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "setlist_item_capo_check" CHECK("setlist_items"."capo_offset" BETWEEN 0 AND 11),
	CONSTRAINT "setlist_item_key_check" CHECK(("setlist_items"."sounding_tonic" IS NULL AND "setlist_items"."sounding_mode" IS NULL) OR ("setlist_items"."sounding_tonic" IS NOT NULL AND "setlist_items"."sounding_mode" IS NOT NULL AND "setlist_items"."sounding_mode" IN ('major', 'minor')))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `setlist_item_position_idx` ON `setlist_items` (`setlist_id`,`position`);--> statement-breakpoint
CREATE TABLE `setlists` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
