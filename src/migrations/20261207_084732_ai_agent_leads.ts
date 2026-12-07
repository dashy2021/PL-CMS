import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "ai_agent_leads" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"full_name" varchar NOT NULL,
  	"work_email" varchar NOT NULL,
  	"organization" varchar NOT NULL,
  	"consent" boolean DEFAULT false NOT NULL,
  	"agent" varchar,
  	"page_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "ai_agent_leads_id" integer;
  CREATE INDEX "ai_agent_leads_updated_at_idx" ON "ai_agent_leads" USING btree ("updated_at");
  CREATE INDEX "ai_agent_leads_created_at_idx" ON "ai_agent_leads" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ai_agent_leads_fk" FOREIGN KEY ("ai_agent_leads_id") REFERENCES "public"."ai_agent_leads"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_ai_agent_leads_id_idx" ON "payload_locked_documents_rels" USING btree ("ai_agent_leads_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ai_agent_leads" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "ai_agent_leads" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_ai_agent_leads_fk";
  
  DROP INDEX "payload_locked_documents_rels_ai_agent_leads_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "ai_agent_leads_id";`)
}
