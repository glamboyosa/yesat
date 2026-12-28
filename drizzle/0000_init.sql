CREATE TABLE "answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"device" text NOT NULL,
	"name" text NOT NULL,
	"limit_amount" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_counts" (
	"day" date NOT NULL,
	"kind" text NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "daily_counts_day_kind_pk" PRIMARY KEY("day","kind")
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"covers" text NOT NULL,
	"organiser_name" text NOT NULL,
	"currency" text NOT NULL,
	"group_size" integer NOT NULL,
	"organiser_device" text NOT NULL,
	"recovery_hash" text,
	"results" jsonb,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plans_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "prices" (
	"plan_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	CONSTRAINT "prices_plan_id_amount_pk" PRIMARY KEY("plan_id","amount")
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "answers" ADD CONSTRAINT "answers_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prices" ADD CONSTRAINT "prices_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "answers_plan_device_idx" ON "answers" USING btree ("plan_id","device");--> statement-breakpoint
CREATE UNIQUE INDEX "answers_plan_name_idx" ON "answers" USING btree ("plan_id",lower("name"));--> statement-breakpoint
CREATE INDEX "answers_device_idx" ON "answers" USING btree ("device");--> statement-breakpoint
CREATE INDEX "plans_organiser_device_idx" ON "plans" USING btree ("organiser_device");