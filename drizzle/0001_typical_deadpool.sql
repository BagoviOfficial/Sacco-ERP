CREATE TABLE "parcel_store_owners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"person_id" uuid NOT NULL,
	"ownership_role" varchar(40) DEFAULT 'OWNER' NOT NULL,
	"starts_at" date,
	"ends_at" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "truck_owners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"person_id" uuid NOT NULL,
	"owner_number" varchar(40) NOT NULL,
	"owner_type" varchar(40) DEFAULT 'INDIVIDUAL' NOT NULL,
	"status" varchar(20) DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "parcel_store_owners" ADD CONSTRAINT "parcel_store_owners_store_id_parcel_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."parcel_stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parcel_store_owners" ADD CONSTRAINT "parcel_store_owners_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "truck_owners" ADD CONSTRAINT "truck_owners_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "parcel_store_owners_store_person_uq" ON "parcel_store_owners" USING btree ("store_id","person_id");--> statement-breakpoint
CREATE INDEX "parcel_store_owners_person_idx" ON "parcel_store_owners" USING btree ("person_id");--> statement-breakpoint
CREATE UNIQUE INDEX "truck_owners_person_uq" ON "truck_owners" USING btree ("person_id");--> statement-breakpoint
CREATE UNIQUE INDEX "truck_owners_number_uq" ON "truck_owners" USING btree ("owner_number");