ALTER TABLE "website"."skill_categories" DROP COLUMN "color";--> statement-breakpoint
ALTER TABLE "website"."skills" ADD COLUMN "icon_type" varchar(20);--> statement-breakpoint
ALTER TABLE "website"."skills" ADD COLUMN "icon_name" varchar(100);--> statement-breakpoint
ALTER TABLE "website"."skills" ADD COLUMN "icon_text" varchar(50);--> statement-breakpoint
ALTER TABLE "website"."skills" ADD COLUMN "svg_url" varchar(500);--> statement-breakpoint
ALTER TABLE "website"."skills" ADD COLUMN "svg_inline" text;--> statement-breakpoint
ALTER TABLE "website"."skills" DROP COLUMN "level";
