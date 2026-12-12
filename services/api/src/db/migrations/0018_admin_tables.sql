CREATE TYPE "public"."admin_role" AS ENUM('owner', 'operator', 'support');--> statement-breakpoint
CREATE TYPE "public"."admin_session_stage" AS ENUM('pending_2fa', 'active');--> statement-breakpoint
CREATE TYPE "public"."admin_status" AS ENUM('active', 'disabled');--> statement-breakpoint
CREATE TABLE "admin_oauth_states" (
	"id" text PRIMARY KEY NOT NULL,
	"state_hash" text NOT NULL,
	"code_verifier" text NOT NULL,
	"nonce" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	CONSTRAINT "admin_oauth_states_id_format" CHECK ("admin_oauth_states"."id" ~ '^aos_[0-9A-HJKMNP-TV-Z]{26}$')
);
--> statement-breakpoint
CREATE TABLE "admin_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"admin_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"stage" "admin_session_stage" DEFAULT 'pending_2fa' NOT NULL,
	"failed_totp_attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"activated_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "admin_sessions_id_format" CHECK ("admin_sessions"."id" ~ '^ads_[0-9A-HJKMNP-TV-Z]{26}$'),
	CONSTRAINT "admin_sessions_failed_range" CHECK ("admin_sessions"."failed_totp_attempts" >= 0),
	CONSTRAINT "admin_sessions_active_has_time" CHECK ("admin_sessions"."stage" <> 'active' OR "admin_sessions"."activated_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "admin_users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"google_sub" text,
	"role" "admin_role" NOT NULL,
	"status" "admin_status" DEFAULT 'active' NOT NULL,
	"totp_ciphertext" text,
	"totp_key_id" text,
	"totp_confirmed_at" timestamp with time zone,
	"totp_last_step" bigint,
	"last_sign_in_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_users_id_format" CHECK ("admin_users"."id" ~ '^adm_[0-9A-HJKMNP-TV-Z]{26}$'),
	CONSTRAINT "admin_users_email_lower" CHECK ("admin_users"."email" = lower("admin_users"."email")),
	CONSTRAINT "admin_users_totp_sealed" CHECK (("admin_users"."totp_ciphertext" IS NULL) = ("admin_users"."totp_key_id" IS NULL)),
	CONSTRAINT "admin_users_totp_confirmed_has_secret" CHECK ("admin_users"."totp_confirmed_at" IS NULL OR "admin_users"."totp_ciphertext" IS NOT NULL)
);
--> statement-breakpoint
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_admin_id_admin_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admin_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_oauth_states_state_hash_key" ON "admin_oauth_states" USING btree ("state_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_sessions_token_hash_key" ON "admin_sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "admin_sessions_admin_id_idx" ON "admin_sessions" USING btree ("admin_id");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_users_google_sub_key" ON "admin_users" USING btree ("google_sub");