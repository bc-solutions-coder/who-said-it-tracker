CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`remote_user` text NOT NULL,
	`email` text,
	`display_name` text NOT NULL,
	`created_at` text NOT NULL,
	`last_seen_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_remote_user_unique` ON `users` (`remote_user`);