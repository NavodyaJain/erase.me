ALTER TYPE "public"."grievance_status" ADD VALUE 'auto_found';--> statement-breakpoint
ALTER TABLE "companies" DROP CONSTRAINT "companies_grievance_provenance";--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "grievance_found_on" date;--> statement-breakpoint
ALTER TABLE "companies" ADD COLUMN "grievance_source_note" text;--> statement-breakpoint
ALTER TABLE "companies" ADD CONSTRAINT "companies_grievance_provenance" CHECK (("companies"."grievance_email" IS NULL AND "companies"."grievance_form_url" IS NULL) OR ("companies"."grievance_source" IS NOT NULL AND ("companies"."grievance_verified_on" IS NOT NULL OR "companies"."grievance_found_on" IS NOT NULL)));