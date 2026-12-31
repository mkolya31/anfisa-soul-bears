import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { testEditor } from '@atelier/cms/testing';
import sharp from 'sharp';
import { snapshot } from '../src/snapshot.ts';

test('Альбом упорядочен по доступности и первой публикации, а не по правкам или созданию черновиков', async () => {
  const { dir, payload } = await testEditor();
  const data = await sharp({
    create: { width: 50, height: 50, channels: 3, background: 'tan' },
  })
    .png()
    .toBuffer();
  const { id: portrait } = await payload.create({
    collection: 'media',
    data: {},
    file: {
      data,
      mimetype: 'image/png',
      name: 'portrait.png',
      size: data.length,
    },
  });
  const home = {
    title: 'Моя мастерская',
    greeting: 'Привет!',
    terms: 'Отправляю по России.',
  };
  await payload.updateGlobal({
    slug: 'home',
    data: { ...home, _status: 'published' },
  });
  await payload.updateGlobal({
    slug: 'home',
    draft: true,
    data: { title: 'Секрет' },
  });
  const about = {
    photo: portrait,
    paragraphs: [{ text: 'Я Анфиса.' }, { text: 'Я шью мишек.' }],
  };
  await payload.updateGlobal({
    slug: 'about',
    data: { ...about, _status: 'published' },
  });
  const result = await snapshot(payload, join(dir, 'public'));
  assert.deepEqual(result.workshop, home);
  assert.deepEqual(result.about?.paragraphs, ['Я Анфиса.', 'Я шью мишек.']);
  assert.match(result.about?.photo.src ?? '', /^\/photos\/.+\.webp$/);
  const publish = (
    name: string,
    availability: 'available' | 'reserved' | 'home' = 'available',
  ) =>
    payload.create({
      collection: 'bears',
      data: {
        name,
        availability,
        priceRub: 5000,
        photos: [portrait],
        birthMonth: '4',
        birthYear: 2025,
        heightCm: 24,
        materials: 'Плюш',
        shortStory: 'Любит лес.',
        _status: 'published',
      },
    });
  const draft = await payload.create({
    collection: 'bears',
    draft: true,
    data: { name: 'Старый черновик' },
  });
  const first = await publish('Первый');
  const album = async () =>
    (await snapshot(payload, join(dir, 'public'))).bears.map(
      (bear) => bear.name,
    );
  assert.deepEqual(await album(), ['Первый']);
  await publish('Дома', 'home');
  await publish('Бронь', 'reserved');
  assert.deepEqual(await album(), ['Первый', 'Бронь', 'Дома']);
  const second = await publish('Второй');
  await payload.update({
    collection: 'bears',
    id: draft.id,
    data: {
      name: 'Третий',
      availability: 'available',
      priceRub: 5000,
      photos: [portrait],
      birthMonth: '4',
      birthYear: 2025,
      heightCm: 24,
      materials: 'Плюш',
      shortStory: 'Любит лес.',
      _status: 'published',
    },
  });
  await payload.update({
    collection: 'bears',
    id: first.id,
    data: { priceRub: 7000, shortStory: 'Новая история', _status: 'published' },
  });
  await payload.update({
    collection: 'bears',
    id: second.id,
    draft: true,
    data: { name: 'Секрет' },
  });
  assert.deepEqual(await album(), [
    'Третий',
    'Второй',
    'Первый',
    'Бронь',
    'Дома',
  ]);
});
