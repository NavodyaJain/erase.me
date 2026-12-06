ALTER TABLE "inboxes" ADD COLUMN "auto_resync_hours" integer DEFAULT 24 NOT NULL;--> statement-breakpoint
ALTER TABLE "inboxes" ADD COLUMN "auto_resync_notice_seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "inboxes" ADD COLUMN "resync_failures" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "inboxes" ADD COLUMN "resync_retry_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "inboxes" ADD CONSTRAINT "inboxes_auto_resync_hours" CHECK ("inboxes"."auto_resync_hours" in (0, 6, 12, 24));--> statement-breakpoint
ALTER TABLE "inboxes" ADD CONSTRAINT "inboxes_resync_failures_nonneg" CHECK ("inboxes"."resync_failures" >= 0);