import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`order_rels\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`order\` integer,
    \`parent_id\` integer NOT NULL,
    \`path\` text NOT NULL,
    \`bears_id\` integer,
    FOREIGN KEY (\`parent_id\`) REFERENCES \`order\`(\`id\`) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (\`bears_id\`) REFERENCES \`bears\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`order_rels_order_idx\` ON \`order_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`order_rels_parent_idx\` ON \`order_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`order_rels_path_idx\` ON \`order_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`order_rels_bears_id_idx\` ON \`order_rels\` (\`bears_id\`);`)
  await db.run(sql`CREATE TABLE \`_order_v_rels\` (
    \`id\` integer PRIMARY KEY NOT NULL,
    \`order\` integer,
    \`parent_id\` integer NOT NULL,
    \`path\` text NOT NULL,
    \`bears_id\` integer,
    FOREIGN KEY (\`parent_id\`) REFERENCES \`_order_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (\`bears_id\`) REFERENCES \`bears\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_order_v_rels_order_idx\` ON \`_order_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_order_v_rels_parent_idx\` ON \`_order_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_order_v_rels_path_idx\` ON \`_order_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_order_v_rels_bears_id_idx\` ON \`_order_v_rels\` (\`bears_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`order_rels\`;`)
  await db.run(sql`DROP TABLE \`_order_v_rels\`;`)
}
