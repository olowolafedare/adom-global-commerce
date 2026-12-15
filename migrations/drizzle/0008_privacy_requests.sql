-- 0008_privacy_requests
-- Privacy export/delete requests submitted from account settings.
-- Additive only: creates the table both privacy endpoints already write to
-- (app/api/account/privacy uses customer_id/type/status; the legacy
-- /api/customers/privacy/request uses customer_id/request_type/status/reference).
CREATE TABLE IF NOT EXISTS "privacy_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"customer_id" uuid REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action,
	"type" text,
	"request_type" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"reference" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "privacy_requests_customer_idx" ON "privacy_requests" USING btree ("customer_id");
