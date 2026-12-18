CREATE TYPE "public"."reminder_channel" AS ENUM('SMS', 'WHATSAPP');--> statement-breakpoint
CREATE TYPE "public"."reminder_status" AS ENUM('PENDING', 'SENT', 'FAILED');--> statement-breakpoint
CREATE TABLE "compliance_reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"compliance_record_id" uuid NOT NULL,
	"channel" "reminder_channel" NOT NULL,
	"recipient" varchar(120) NOT NULL,
	"message" text NOT NULL,
	"scheduled_for" date NOT NULL,
	"status" "reminder_status" DEFAULT 'PENDING' NOT NULL,
	"provider_reference" varchar(160),
	"sent_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "qr_token_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "qr_token_issued_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "compliance_reminders" ADD CONSTRAINT "compliance_reminders_compliance_record_id_compliance_records_id_fk" FOREIGN KEY ("compliance_record_id") REFERENCES "public"."compliance_records"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "compliance_reminders_record_channel_date_uq" ON "compliance_reminders" USING btree ("compliance_record_id","channel","scheduled_for","recipient");--> statement-breakpoint
CREATE INDEX "compliance_reminders_status_idx" ON "compliance_reminders" USING btree ("status","scheduled_for");--> statement-breakpoint
CREATE UNIQUE INDEX "vehicles_qr_token_hash_uq" ON "vehicles" USING btree ("qr_token_hash");