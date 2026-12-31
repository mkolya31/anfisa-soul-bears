import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`information\` (
    \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    \`purpose\` text DEFAULT 'Мишка создан для коллекции и не подходит для активной игры.',
    \`kit\` text DEFAULT 'Паспорт мишки, мешочек для хранения и подарочная коробка.',
    \`care\` text,
    \`terms\` text,
    \`_status\` text DEFAULT 'draft',
    \`updated_at\` text,
    \`created_at\` text
  );
  `)
  await db.run(sql`CREATE INDEX \`information__status_idx\` ON \`information\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_information_v\` (
    \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    \`version_purpose\` text DEFAULT 'Мишка создан для коллекции и не подходит для активной игры.',
    \`version_kit\` text DEFAULT 'Паспорт мишки, мешочек для хранения и подарочная коробка.',
    \`version_care\` text,
    \`version_terms\` text,
    \`version__status\` text DEFAULT 'draft',
    \`version_updated_at\` text,
    \`version_created_at\` text,
    \`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
    \`latest\` integer
  );
  `)
  await db.run(sql`CREATE INDEX \`_information_v_version_version__status_idx\` ON \`_information_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_information_v_created_at_idx\` ON \`_information_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_information_v_updated_at_idx\` ON \`_information_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_information_v_latest_idx\` ON \`_information_v\` (\`latest\`);`)
  await db.run(sql`ALTER TABLE \`bears\` ADD \`story\` text;`)
  await db.run(sql`ALTER TABLE \`bears\` ADD \`description\` text;`)
  await db.run(sql`ALTER TABLE \`bears\` ADD \`filling\` text;`)
  await db.run(sql`ALTER TABLE \`bears\` ADD \`eyes\` text;`)
  await db.run(sql`ALTER TABLE \`bears\` ADD \`joints\` text;`)
  await db.run(sql`ALTER TABLE \`bears\` ADD \`accessories\` text;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` ADD \`version_story\` text;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` ADD \`version_description\` text;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` ADD \`version_filling\` text;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` ADD \`version_eyes\` text;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` ADD \`version_joints\` text;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` ADD \`version_accessories\` text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`information\`;`)
  await db.run(sql`DROP TABLE \`_information_v\`;`)
  await db.run(sql`ALTER TABLE \`bears\` DROP COLUMN \`story\`;`)
  await db.run(sql`ALTER TABLE \`bears\` DROP COLUMN \`description\`;`)
  await db.run(sql`ALTER TABLE \`bears\` DROP COLUMN \`filling\`;`)
  await db.run(sql`ALTER TABLE \`bears\` DROP COLUMN \`eyes\`;`)
  await db.run(sql`ALTER TABLE \`bears\` DROP COLUMN \`joints\`;`)
  await db.run(sql`ALTER TABLE \`bears\` DROP COLUMN \`accessories\`;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` DROP COLUMN \`version_story\`;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` DROP COLUMN \`version_description\`;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` DROP COLUMN \`version_filling\`;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` DROP COLUMN \`version_eyes\`;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` DROP COLUMN \`version_joints\`;`)
  await db.run(sql`ALTER TABLE \`_bears_v\` DROP COLUMN \`version_accessories\`;`)
}
