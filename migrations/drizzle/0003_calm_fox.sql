ALTER TABLE "users" ADD COLUMN "updated_at" timestamp with time zone;
--> statement-breakpoint
UPDATE "users" SET "updated_at" = "created_at";
p--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DEFAULT now();
