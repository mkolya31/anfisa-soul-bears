import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';
import { testEditor } from './fixture.ts';

test('замена снимка в медиатеке обновляет опубликованный портрет и ставит сборку в очередь', async () => {
  const { payload } = await testEditor();
  const user = await payload.create({
    collection: 'users',
    data: { email: 'editor@example.test', password: crypto.randomUUID() },
  });
  const dataBefore = await sharp({
    create: { width: 40, height: 50, channels: 3, background: 'tan' },
  })
    .png()
    .toBuffer();
  const photo = await payload.create({
    collection: 'media',
    data: {},
    file: {
      name: 'portrait.png',
      data: dataBefore,
      size: dataBefore.length,
      mimetype: 'image/png',
    },
  });
  const { id } = await payload.create({
    collection: 'bears',
    data: {
      name: 'Лёва',
      photos: [photo.id],
      birthMonth: '4',
      birthYear: 2024,
      heightCm: 20,
      materials: 'Плюш',
      shortStory: 'Любит мёд',
      availability: 'home',
      _status: 'published',
    },
  });
  const pendingJobs = async () =>
    (await payload.find({ collection: 'payload-jobs' })).docs.map(
      (job) => job.id,
    );
  const previous = await pendingJobs();
  const data = await sharp({
    create: { width: 60, height: 80, channels: 3, background: 'red' },
  })
    .png()
    .toBuffer();
  await payload.update({
    collection: 'media',
    id: photo.id,
    overrideAccess: false,
    user,
    data: { alt: 'Лёва в шапке' },
    file: { name: 'new.png', mimetype: 'image/png', data, size: data.length },
  });
  const bear = await payload.findByID({ collection: 'bears', id, depth: 1 });
  assert.equal(
    typeof bear.photos[0] === 'object' && bear.photos[0].alt,
    'Лёва в шапке',
  );
  assert.equal(typeof bear.photos[0] === 'object' && bear.photos[0].width, 60);
  assert.notDeepEqual(await pendingJobs(), previous);
});
