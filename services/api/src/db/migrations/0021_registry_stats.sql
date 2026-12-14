CREATE TABLE "registry_stats" (
	"company_id" text NOT NULL,
	"methodology_version" integer NOT NULL,
	"window_start" date NOT NULL,
	"window_end" date NOT NULL,
	"counted_requests" integer NOT NULL,
	"distinct_users" integer NOT NULL,
	"in_progress" integer NOT NULL,
	"excluded_web_form" integer NOT NULL,
	"excluded_bounced" integer NOT NULL,
	"excluded_test_send" integer NOT NULL,
	"no_reply" integer NOT NULL,
	"replied_no_answer" integer NOT NULL,
	"reported_erased" integer NOT NULL,
	"reported_refused" integer NOT NULL,
	"reported_info_requested" integer NOT NULL,
	"reported_legal_reason" integer NOT NULL,
	"median_reply_days" numeric(6, 2),
	"refreshed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "registry_stats_pkey" PRIMARY KEY("company_id","methodology_version"),
	CONSTRAINT "registry_stats_counts_nonneg" CHECK (least("registry_stats"."counted_requests", "registry_stats"."distinct_users", "registry_stats"."in_progress", "registry_stats"."excluded_web_form", "registry_stats"."excluded_bounced", "registry_stats"."excluded_test_send", "registry_stats"."no_reply", "registry_stats"."replied_no_answer", "registry_stats"."reported_erased", "registry_stats"."reported_refused", "registry_stats"."reported_info_requested", "registry_stats"."reported_legal_reason") >= 0),
	CONSTRAINT "registry_stats_categories_add_up" CHECK ("registry_stats"."counted_requests" = "registry_stats"."no_reply" + "registry_stats"."replied_no_answer" + "registry_stats"."reported_erased" + "registry_stats"."reported_refused" + "registry_stats"."reported_info_requested" + "registry_stats"."reported_legal_reason"),
	CONSTRAINT "registry_stats_window_order" CHECK ("registry_stats"."window_start" <= "registry_stats"."window_end")
);
--> statement-breakpoint
ALTER TABLE "registry_stats" ADD CONSTRAINT "registry_stats_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "registry_stats_version_idx" ON "registry_stats" USING btree ("methodology_version");--> statement-breakpoint
-- Counts only. Refreshed in place by the registry job (upsert), never deleted by the app role.
GRANT SELECT, INSERT, UPDATE ON "registry_stats" TO erase_app;
