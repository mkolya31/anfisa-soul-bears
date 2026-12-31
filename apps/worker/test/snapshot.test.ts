import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { testEditor } from '@atelier/cms/testing';
import { handleEndpoints } from 'payload';
import sharp from 'sharp';
import { snapshot } from '../src/snapshot.ts';

test('снимок содержит только опубликованные поля и производные фото, цена уже дома остаётся в CMS', async () => {
  const { dir, payload } = await testEditor();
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
      availability: 'available',
      shortStory: 'Любит лес.',
      story: 'Утро в лесу',
      description: 'Пушистый',
      filling: 'Опилки',
      eyes: 'Стекло',
      joints: 'Шплинты',
      accessories: 'Шарф',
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
    data: {
      story: 'Секрет',
      shortStory: 'Секретная история',
      photos: [secret],
    },
  });
  await payload.create({
    collection: 'bears',
    draft: true,
    data: { name: 'Черновик' },
  });
  const data = {
    title: 'Мишка на заказ',
    greeting: 'Я сошью вашего мишку',
    portrait,
    steps: Array.from({ length: 5 }, (_, i) => ({
      title: 'Шаг',
      text: 'Текст',
      photo: i === 0 ? portrait : null,
    })),
    invitation: 'Напишите мне',
    examples: [id],
    duration: 'Месяц',
    note: 'До осени занята',
    priceRub: 20000,
    _status: 'published' as const,
  };
  const before = await payload.find({ collection: 'payload-jobs' });
  await payload.updateGlobal({ slug: 'order', data });
  const jobs = await payload.find({ collection: 'payload-jobs' });
  assert.notEqual(jobs.docs[0].id, before.docs[0].id);
  await payload.updateGlobal({
    slug: 'order',
    draft: true,
    data: { greeting: 'Секрет', portrait: secret, examples: [] },
  });
  assert.equal(
    (await payload.find({ collection: 'payload-jobs' })).docs[0].id,
    jobs.docs[0].id,
  );
  const info = {
    purpose: 'Для коллекции',
    kit: 'Паспорт',
    care: 'Беречь от воды',
    terms: 'Доставка по России',
  };
  await payload.updateGlobal({
    slug: 'information',
    data: { ...info, _status: 'published' },
  });
  await payload.updateGlobal({
    slug: 'information',
    draft: true,
    data: { care: 'Секрет' },
  });
  const output = join(dir, 'public');
  const credentials = {
    email: 'editor@example.test',
    password: crypto.randomUUID(),
  };
  await payload.create({ collection: 'users', data: credentials });
  const { token } = await payload.login({
    collection: 'users',
    data: credentials,
  });
  const change = async (availability: string) => {
    const response = await handleEndpoints({
      config: payload.config,
      request: new Request(
        'http://localhost/api/bears/' + id + '/availability',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'JWT ' + token,
          },
          body: JSON.stringify({ availability }),
        },
      ),
    });
    assert.equal(response.status, 200, await response.text());
    return (await snapshot(payload, output)).bears[0];
  };
  const reserved = await change('reserved');
  assert.equal(reserved.availability, 'reserved');
  assert.equal(reserved.priceRub, 987654);
  assert.equal(reserved.shortStory, 'Любит лес.');
  const sold = await change('home');
  assert.equal(sold.availability, 'home');
  const result = await snapshot(payload, output);
  assert.deepEqual(result.information, info);
  assert.ok(result.order);
  assert.deepEqual(result.order.examples, [id]);
  assert.equal(result.order.greeting, data.greeting);
  assert.equal(result.order.steps.length, 5);
  assert.equal(result.order.steps[0].photo?.src, result.order.portrait.src);
  assert.equal(result.order.note, data.note);
  assert.equal(result.order.duration, data.duration);
  assert.equal(result.order.priceRub, data.priceRub);
  assert.equal(result.bears.length, 1);
  const bear = result.bears[0];
  assert.equal(bear.availability, 'home');
  assert.equal(bear.slug, reserved.slug);
  assert.deepEqual(bear.photos, reserved.photos);
  assert.equal(bear.shortStory, 'Любит лес.');
  assert.equal(bear.story, 'Утро в лесу');
  assert.equal(bear.description, 'Пушистый');
  assert.equal(bear.filling, 'Опилки');
  assert.equal(bear.eyes, 'Стекло');
  assert.equal(bear.joints, 'Шплинты');
  assert.equal(bear.accessories, 'Шарф');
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
  assert.equal(bear.slug, 'timofey');
  const rename = (slug: string) =>
    payload.update({
      collection: 'bears',
      id,
      data: { slug, _status: 'published' },
    });
  await rename('tima');
  await rename('tim');
  await payload.update({
    collection: 'bears',
    id,
    data: { shortStory: 'Новая история', _status: 'published' },
  });
  await payload.update({
    collection: 'bears',
    id,
    draft: true,
    data: { slug: 'private' },
  });
  const renamed = await snapshot(payload, join(dir, crypto.randomUUID()));
  assert.equal(renamed.bears[0].slug, 'tim');
  assert.deepEqual(renamed.redirects, { timofey: 'tim', tima: 'tim' });
  for (const slug of ['timofey', 'tima', 'tim', 'private'])
    await assert.rejects(
      payload.create({ collection: 'bears', draft: true, data: { slug } }),
      { name: 'ValidationError' },
    );
  await payload.update({
    collection: 'bears',
    id,
    unpublishAllLocales: true,
    data: { _status: 'draft' },
  });
  assert.deepEqual(await snapshot(payload, join(dir, crypto.randomUUID())), {
    bears: [],
    redirects: {},
    order: { ...result.order, examples: [] },
    information: info,
  });
  const saved = await payload.findByID({
    collection: 'bears',
    id,
    draft: true,
  });
  assert.equal(saved.slug, 'private');
  await assert.rejects(
    payload.create({ collection: 'bears', draft: true, data: { slug: 'tim' } }),
    { name: 'ValidationError' },
  );
  await rename('tim');
  assert.deepEqual(
    (await snapshot(payload, join(dir, crypto.randomUUID()))).redirects,
    {
      timofey: 'tim',
      tima: 'tim',
    },
  );
  await rename('new');
  assert.deepEqual(
    (await snapshot(payload, join(dir, crypto.randomUUID()))).redirects,
    {
      timofey: 'new',
      tima: 'new',
      tim: 'new',
    },
  );
});
