CREATE TABLE `labels` (
	`color` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `quote_labels` (
	`quote_id` text NOT NULL,
	`color` text NOT NULL,
	PRIMARY KEY(`quote_id`, `color`),
	FOREIGN KEY (`quote_id`) REFERENCES `quotes`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `quote_labels_color_idx` ON `quote_labels` (`color`);