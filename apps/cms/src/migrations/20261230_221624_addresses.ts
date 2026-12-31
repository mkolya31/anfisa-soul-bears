import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`bears_previous_slugs\` (
    \`_order\` integer NOT NULL,
    \`_parent_id\` integer NOT NULL,
    \`id\` text PRIMARY KEY NOT NULL,
    \`slug\` text,
    FOREIGN KEY (\`_parent_id\`) REFERENCES \`bears\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`bears_previous_slugs_order_idx\` ON \`bears_previous_slugs\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`bears_previous_slugs_parent_id_idx\` ON \`bears_previous_slugs\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_bears_v_version_previous_slugs\` (
    \`_order\` integer NOT NULL,
    \`_parent_id\` integer NOT NULL,
    \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    \`slug\` text,
    \`_uuid\` text,
    FOREIGN KEY (\`_parent_id\`) REFERENCES \`_bears_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_bears_v_version_previous_slugs_order_idx\` ON \`_bears_v_version_previous_slugs\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_bears_v_version_previous_slugs_parent_id_idx\` ON \`_bears_v_version_previous_slugs\` (\`_parent_id\`);`)
  await db.run(sql`ALTER TABLE \`bears\` ADD \`slug\` text;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` ADD \`version_slug\` text;`)
  await db.run(sql`UPDATE bears SET slug = CAST(id AS text) WHERE _status = 'published';`)
  await db.run(sql`UPDATE _bears_v SET version_slug = CAST(parent_id AS text) WHERE parent_id IN (SELECT id FROM bears WHERE _status = 'published');`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`bears_previous_slugs\`;`)
  await db.run(sql`DROP TABLE \`_bears_v_version_previous_slugs\`;`)
  await db.run(sql`ALTER TABLE \`bears\` DROP COLUMN \`slug\`;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` DROP COLUMN \`version_slug\`;`)
}
