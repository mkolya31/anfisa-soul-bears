import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { getPayload, ValidationError } from 'payload';
import sharp from 'sharp';

const dataDir = await mkdtemp(join(tmpdir(), 'atelier-'));
process.env.DATA_DIR = dataDir;
process.env.DATABASE_URL = 'file::memory:';
process.env.PAYLOAD_SECRET = crypto.randomUUID();
const { default: config } = await import('../src/payload.config.ts');
const payload = await getPayload({ config });
after(async () => {
  await payload.destroy();
  await rm(dataDir, { recursive: true, force: true });
});

test('мастерица возвращается к черновику без фото, витрина не обновляется', async () => {
  const { id } = await payload.create({
    collection: 'bears',
    draft: true,
    data: { name: 'Лёва' },
  });
  const bear = await payload.findByID({ collection: 'bears', id, draft: true });
  assert.equal(bear.name, 'Лёва');
  assert.equal(bear._status, 'draft');
  assert.equal(
    (await payload.count({ collection: 'payload-jobs' })).totalDocs,
    0,
  );
});

test('редактор перечисляет пропуски при публикации пустой карточки', async () => {
  const { id } = await payload.create({
    collection: 'bears',
    draft: true,
    data: {},
  });
  await assert.rejects(
    payload.update({
      collection: 'bears',
      id,
      data: { name: '  ', _status: 'published' },
    }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      assert.deepEqual(error.data.errors.map((e) => e.path).sort(), [
        'availability',
        'birthMonth',
        'birthYear',
        'heightCm',
        'materials',
        'name',
        'photos',
        'shortStory',
      ]);
      return true;
    },
  );
});

test('редактор отклоняет ссылку на отсутствующую фотографию', async () => {
  const { id } = await payload.create({
    collection: 'bears',
    draft: true,
    data: {},
  });
  await assert.rejects(
    payload.update({
      collection: 'bears',
      id,
      data: { photos: [99999], _status: 'published' },
    }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      assert.ok(error.data.errors.some((e) => e.path === 'photos'));
      return true;
    },
  );
});

test('цена обязательна в наличии и при брони, мишку уже дома можно опубликовать без цены', async () => {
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
  const bear = {
    name: 'Лёва',
    photos: [photo.id],
    heightCm: 23,
    birthMonth: '5' as const,
    birthYear: 2026,
    materials: 'Мохер',
    shortStory: 'Любит мёд.',
  };
  for (const availability of ['available', 'reserved'] as const) {
    await assert.rejects(
      payload.create({ collection: 'bears', data: { ...bear, availability } }),
      (error) => {
        assert.ok(error instanceof ValidationError);
        assert.deepEqual(
          error.data.errors.map((e) => e.path),
          ['priceRub'],
        );
        return true;
      },
    );
  }
  const { id } = await payload.create({
    collection: 'bears',
    data: { ...bear, availability: 'home', _status: 'published' },
  });
  const pendingJobs = async () =>
    (await payload.find({ collection: 'payload-jobs' })).docs.map(
      (job) => job.id,
    );
  const publication = await pendingJobs();
  assert.equal(publication.length, 1);
  await payload.update({
    collection: 'bears',
    id,
    draft: true,
    data: { shortStory: 'Новая история' },
  });
  assert.deepEqual(await pendingJobs(), publication);
  assert.equal(
    (await payload.findByID({ collection: 'bears', id })).shortStory,
    'Любит мёд.',
  );
});

test('гости не читают коллекции и версии, регистрация закрыта', async () => {
  for (const collection of [
    'users',
    'media',
    'bears',
    'payload-jobs',
  ] as const) {
    await assert.rejects(payload.find({ collection, overrideAccess: false }), {
      status: 403,
    });
  }
  await assert.rejects(
    payload.findVersions({ collection: 'bears', overrideAccess: false }),
    { status: 403 },
  );
  await assert.rejects(
    payload.create({
      collection: 'users',
      overrideAccess: false,
      data: { email: 'guest@example.test', password: crypto.randomUUID() },
    }),
    { status: 403 },
  );
});

test('у мастерицы одна учётная запись', async () => {
  const user = await payload.create({
    collection: 'users',
    data: { email: 'editor@example.test', password: crypto.randomUUID() },
  });
  await assert.rejects(
    payload.create({
      collection: 'users',
      overrideAccess: false,
      user,
      data: { email: 'another@example.test', password: crypto.randomUUID() },
    }),
    { status: 403 },
  );
});
