import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after } from 'node:test';
import { getPayload } from 'payload';
import sharp from 'sharp';

export const testEditor = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'atelier-'));
  process.env.DATA_DIR = dir;
  process.env.DATABASE_URL = 'file::memory:';
  process.env.PAYLOAD_SECRET = crypto.randomUUID();
  const { default: config } = await import('../src/payload.config.ts');
  const payload = await getPayload({ config });
  after(async () => {
    sharp.cache(false);
    await payload.destroy();
    await rm(dir, { recursive: true, force: true });
  });
  return { dir, payload };
};
