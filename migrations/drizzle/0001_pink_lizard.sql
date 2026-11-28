CREATE TABLE "registration_intents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"central_registration_id" text,
	"name" text NOT NULL,
	"phone_number" text NOT NULL,
	"country_code" char(2) DEFAULT 'NG' NOT NULL,
	"password_hash" text NOT NULL,
	"subject_id" text,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "registration_intents_expires_idx" ON "registration_intents" USING btree ("expires_at");