import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { getPayload } from 'payload';
import sharp from 'sharp';
import { snapshot } from '../src/snapshot.ts';

test('снимок содержит только опубликованные поля и производные фото, цена уже дома остаётся в CMS', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'snapshot-'));
  process.env.DATA_DIR = dir;
  process.env.DATABASE_URL = 'file::memory:';
  process.env.PAYLOAD_SECRET = crypto.randomUUID();
  const { default: config } = await import('@atelier/cms');
  const payload = await getPayload({ config });
  t.after(async () => {
    sharp.cache(false);
    await payload.destroy();
    await rm(dir, { recursive: true, force: true });
  });
  const upload = async (color: string) => {
    const data = await sharp({
      create: { width: 50, height: 50, channels: 3, background: color },
    })
      .jpeg()
      .withMetadata()
      .toBuffer();
    const photo = await payload.create({
      collection: 'media',
      data: {},
      file: {
        name: color + '.jpg',
        mimetype: 'image/jpeg',
        data,
        size: data.length,
      },
    });
    return photo.id;
  };
  const portrait = await upload('tan');
  const secret = await upload('red');
  const { id } = await payload.create({
    collection: 'bears',
    data: {
      name: 'Тимофей',
      availability: 'home',
      shortStory: 'Любит лес.',
      priceRub: 987654,
      photos: [portrait],
      birthMonth: '4',
      birthYear: 2025,
      heightCm: 24,
      materials: 'Плюш',
      _status: 'published',
    },
  });
  await payload.update({
    collection: 'bears',
    id,
    draft: true,
    data: { shortStory: 'Секретная история', photos: [secret] },
  });
  await payload.create({
    collection: 'bears',
    draft: true,
    data: { name: 'Черновик' },
  });
  const output = join(dir, 'public');
  const result = await snapshot(payload, output);
  assert.equal(result.bears.length, 1);
  const bear = result.bears[0];
  assert.equal(bear.shortStory, 'Любит лес.');
  assert.ok(!('priceRub' in bear));
  assert.equal(
    (await payload.findByID({ collection: 'bears', id })).priceRub,
    987654,
  );
  assert.doesNotMatch(
    JSON.stringify(result),
    /987654|Черновик|Секрет|\.jpg|\/api\/|createdAt/,
  );
  const files = await readdir(join(output, 'photos'));
  assert.equal(files.length, 1);
  const [file] = files;
  assert.equal(bear.photos[0].src, '/photos/' + file);
  const image = sharp(join(output, 'photos', file));
  const meta = await image.metadata();
  assert.equal(meta.format, 'webp');
  assert.equal(meta.exif, undefined);
  assert.ok((await image.stats()).channels[1].mean > 100);
});
