CREATE TABLE "admin_reveals" (
	"id" text PRIMARY KEY NOT NULL,
	"admin_id" text NOT NULL,
	"user_id" text NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "admin_reveals_id_format" CHECK ("admin_reveals"."id" ~ '^rvl_[0-9A-HJKMNP-TV-Z]{26}$'),
	CONSTRAINT "admin_reveals_reason_length" CHECK (char_length("admin_reveals"."reason") BETWEEN 10 AND 500),
	CONSTRAINT "admin_reveals_expiry_order" CHECK ("admin_reveals"."expires_at" > "admin_reveals"."created_at")
);
--> statement-breakpoint
CREATE TABLE "company_contacts" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text NOT NULL,
	"channel" text NOT NULL,
	"value" text NOT NULL,
	"source_url" text NOT NULL,
	"snippet" text NOT NULL,
	"status" "grievance_status" NOT NULL,
	"found_by" text NOT NULL,
	"found_at" timestamp with time zone NOT NULL,
	"verified_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_contacts_id_format" CHECK ("company_contacts"."id" ~ '^cct_[0-9A-HJKMNP-TV-Z]{26}$'),
	CONSTRAINT "company_contacts_channel_valid" CHECK ("company_contacts"."channel" in ('email', 'web_form')),
	CONSTRAINT "company_contacts_found_by_valid" CHECK ("company_contacts"."found_by" in ('catalog', 'discovery', 'user', 'admin')),
	CONSTRAINT "company_contacts_source_https" CHECK ("company_contacts"."source_url" ~ '^https://[^[:space:]]+$'),
	CONSTRAINT "company_contacts_snippet_length" CHECK (char_length("company_contacts"."snippet") BETWEEN 1 AND 500),
	CONSTRAINT "company_contacts_value_format" CHECK (("company_contacts"."channel" = 'email' AND "company_contacts"."value" ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$') OR ("company_contacts"."channel" = 'web_form' AND "company_contacts"."value" ~ '^https://[^[:space:]]+$')),
	CONSTRAINT "company_contacts_verified_has_date" CHECK ("company_contacts"."status" <> 'verified' OR "company_contacts"."verified_on" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "contact_demand" (
	"domain" text PRIMARY KEY NOT NULL,
	"holder_count" integer NOT NULL,
	"refreshed_at" timestamp with time zone NOT NULL,
	"discovery_checked_at" timestamp with time zone,
	CONSTRAINT "contact_demand_count_nonneg" CHECK ("contact_demand"."holder_count" >= 0),
	CONSTRAINT "contact_demand_domain_format" CHECK ("contact_demand"."domain" ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$')
);
--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "may_keep_records" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "admin_reveals" ADD CONSTRAINT "admin_reveals_admin_id_admin_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_contacts" ADD CONSTRAINT "company_contacts_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_reveals_admin_user_idx" ON "admin_reveals" USING btree ("admin_id","user_id","expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "company_contacts_company_value_key" ON "company_contacts" USING btree ("company_id","channel","value");--> statement-breakpoint
CREATE INDEX "company_contacts_status_idx" ON "company_contacts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "contact_demand_discovery_idx" ON "contact_demand" USING btree ("discovery_checked_at");--> statement-breakpoint
ALTER TABLE "companies" ADD CONSTRAINT "companies_keep_labels_exclusive" CHECK (NOT ("companies"."must_keep" AND "companies"."may_keep_records"));--> statement-breakpoint
-- The demand queue and found contacts are rewritten in place by their jobs and by review, never deleted by the app role.
GRANT SELECT, INSERT, UPDATE ON "contact_demand", "company_contacts" TO erase_app;--> statement-breakpoint
-- A reveal is a record of what a staff member saw and why: append-only, like the audit log.
GRANT SELECT, INSERT ON "admin_reveals" TO erase_app;
