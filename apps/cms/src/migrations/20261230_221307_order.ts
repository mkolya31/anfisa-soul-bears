import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`order_steps\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`title\` text,
  	\`text\` text,
  	\`photo_id\` integer,
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`order\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`order_steps_order_idx\` ON \`order_steps\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`order_steps_parent_id_idx\` ON \`order_steps\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`order_steps_photo_idx\` ON \`order_steps\` (\`photo_id\`);`)
  await db.run(sql`CREATE TABLE \`order\` (
  	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  	\`title\` text,
  	\`greeting\` text,
  	\`portrait_id\` integer,
  	\`price_rub\` numeric,
  	\`duration\` text,
  	\`note\` text,
  	\`invitation\` text,
  	\`_status\` text DEFAULT 'draft',
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`portrait_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`order_portrait_idx\` ON \`order\` (\`portrait_id\`);`)
  await db.run(sql`CREATE INDEX \`order__status_idx\` ON \`order\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_order_v_version_steps\` (
  	\`_order\` integer NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  	\`title\` text,
  	\`text\` text,
  	\`photo_id\` integer,
  	\`_uuid\` text,
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_order_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_order_v_version_steps_order_idx\` ON \`_order_v_version_steps\` (\`_order\`);`)
  await db.run(sql`CREATE INDEX \`_order_v_version_steps_parent_id_idx\` ON \`_order_v_version_steps\` (\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_order_v_version_steps_photo_idx\` ON \`_order_v_version_steps\` (\`photo_id\`);`)
  await db.run(sql`CREATE TABLE \`_order_v\` (
  	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  	\`version_title\` text,
  	\`version_greeting\` text,
  	\`version_portrait_id\` integer,
  	\`version_price_rub\` numeric,
  	\`version_duration\` text,
  	\`version_note\` text,
  	\`version_invitation\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`version_portrait_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_order_v_version_version_portrait_idx\` ON \`_order_v\` (\`version_portrait_id\`);`)
  await db.run(sql`CREATE INDEX \`_order_v_version_version__status_idx\` ON \`_order_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_order_v_created_at_idx\` ON \`_order_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_order_v_updated_at_idx\` ON \`_order_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_order_v_latest_idx\` ON \`_order_v\` (\`latest\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`order_steps\`;`)
  await db.run(sql`DROP TABLE \`order\`;`)
  await db.run(sql`DROP TABLE \`_order_v_version_steps\`;`)
  await db.run(sql`DROP TABLE \`_order_v\`;`)
}
