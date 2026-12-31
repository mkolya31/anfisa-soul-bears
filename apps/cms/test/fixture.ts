import type { SQLiteAdapter } from '@payloadcms/db-sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { after } from 'node:test';
import { getPayload, type Payload } from 'payload';
import sharp from 'sharp';

export const testEditor = async (
  publish?: (payload: Payload, id: number) => Promise<void>,
) => {
  const dir = await mkdtemp(join(process.cwd(), '.atelier-'));
  process.env.DATA_DIR = dir;
  process.env.DATABASE_URL = pathToFileURL(join(dir, 'test.db')).href;
  process.env.PAYLOAD_SECRET = crypto.randomUUID();
  const { editorConfig } = await import('../src/payload.config.ts');
  const payload = await getPayload({ config: editorConfig(publish) });
  after(async () => {
    sharp.cache(false);
    await payload.destroy();
    const client = payload.db.client as unknown as SQLiteAdapter['client'];
    client.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 5 });
  });
  return { dir, payload };
};

export const bearWithPhoto = async (payload: Payload) => {
  const data = await sharp({
    create: { width: 40, height: 60, channels: 3, background: 'tan' },
  })
    .png()
    .toBuffer();
  const photo = await payload.create({
    collection: 'media',
    data: {},
    file: {
      name: 'portrait.png',
      data,
      size: data.length,
      mimetype: 'image/png',
    },
  });
  return {
    name: 'Лёва',
    photos: [photo.id],
    heightCm: 23,
    birthMonth: '5' as const,
    birthYear: 2026,
    materials: 'Мохер',
    shortStory: 'Любит мёд.',
  };
};
