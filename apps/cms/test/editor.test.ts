import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeAvailability } from '../src/changeAvailability.ts';
import { createLocalReq, ValidationError } from 'payload';
import sharp from 'sharp';
import { testEditor } from './fixture.ts';

const { payload } = await testEditor();
const user = await payload.create({
  collection: 'users',
  data: { email: 'editor@example.test', password: crypto.randomUUID() },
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

const bearWithPhoto = async () => {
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

test('цена обязательна в наличии и при брони, мишку уже дома можно опубликовать без цены', async () => {
  const bear = await bearWithPhoto();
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
  const home = await payload.create({
    collection: 'bears',
    data: { ...bear, availability: 'home', _status: 'published' },
  });
  assert.equal(home._status, 'published');
});

const publishBear = async () =>
  payload.create({
    collection: 'bears',
    data: {
      ...(await bearWithPhoto()),
      availability: 'available',
      priceRub: 12000,
      _status: 'published',
    },
  });

const pendingJobs = async () =>
  (await payload.find({ collection: 'payload-jobs' })).docs.map(
    (job) => job.id,
  );
test('сохранение черновика не заменяет задание, повторная публикация с выборкой полей обновляет его', async () => {
  const { id } = await publishBear();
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
  await payload.update({
    collection: 'bears',
    id,
    select: { name: true },
    data: { _status: 'published', shortStory: 'Новая история' },
  });
  const next = await pendingJobs();
  assert.equal(next.length, 1);
  assert.notDeepEqual(next, publication);
});

test('редактор отклоняет снятие с публикации, пока оно не поддерживается витриной', async () => {
  const { id } = await publishBear();
  await assert.rejects(
    payload.update({
      collection: 'bears',
      id,
      unpublishAllLocales: true,
      data: { _status: 'draft' },
    }),
    { status: 403 },
  );
  assert.equal(
    (await payload.findByID({ collection: 'bears', id }))._status,
    'published',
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

test('бронь меняет только доступность, публикация старого черновика сохраняет бронь', async () => {
  const { id } = await publishBear();
  const req = await createLocalReq({ user }, payload);
  const photos = (await bearWithPhoto()).photos;
  await payload.update({
    collection: 'bears',
    id,
    draft: true,
    data: { photos, shortStory: 'Черновик', priceRub: 15000 },
  });
  const read = (draft: boolean) =>
    payload.findByID({ collection: 'bears', id, depth: 0, draft });
  const original = await read(false);
  const previous = await pendingJobs();
  await changeAvailability(req, id, 'reserved');
  assert.notDeepEqual(await pendingJobs(), previous);
  const published = await read(false);
  assert.equal(published.availability, 'reserved');
  assert.deepEqual(published.photos, original.photos);
  assert.equal(published.shortStory, original.shortStory);
  const draft = await read(true);
  assert.equal(draft.availability, 'reserved');
  assert.equal(draft.shortStory, 'Черновик');
  assert.deepEqual(draft.photos, photos);
  assert.equal(draft.priceRub, 15000);
  await payload.update({
    collection: 'bears',
    id,
    data: {
      photos,
      shortStory: 'Черновик',
      priceRub: 15000,
      availability: 'available',
      _status: 'published',
    },
  });
  assert.equal((await read(false)).availability, 'reserved');
});

test('без цены нельзя вернуть мишку в наличие или поставить бронь', async () => {
  const { id } = await payload.create({
    collection: 'bears',
    data: {
      ...(await bearWithPhoto()),
      availability: 'home',
      _status: 'published',
    },
  });
  const req = await createLocalReq({ user }, payload);
  for (const status of ['available', 'reserved'])
    await assert.rejects(changeAvailability(req, id, status), /Укажите цену/);
  assert.equal(
    (await payload.findByID({ collection: 'bears', id })).availability,
    'home',
  );
});

test('только мастерица меняет доступность опубликованной работы', async () => {
  const { id } = await publishBear();
  await assert.rejects(
    changeAvailability(await createLocalReq({}, payload), id, 'home'),
    { status: 403 },
  );
  const req = await createLocalReq({ user }, payload);
  await assert.rejects(changeAvailability(req, id, 'other'), { status: 400 });
  const draft = await payload.create({
    collection: 'bears',
    draft: true,
    data: { name: 'Малыш' },
  });
  await assert.rejects(changeAvailability(req, draft.id, 'home'), {
    status: 400,
  });
  await changeAvailability(req, id, 'reserved');
  await changeAvailability(req, id, 'available');
  assert.equal(
    (await payload.findByID({ collection: 'bears', id })).availability,
    'available',
  );
  await changeAvailability(req, id, 'home');
  const sold = await payload.findByID({ collection: 'bears', id });
  assert.equal(sold.availability, 'home');
  assert.equal(sold.priceRub, 12000);
  await payload.update({
    collection: 'bears',
    id,
    data: { ...sold, availability: 'available', shortStory: 'Уже дома.' },
  });
  assert.equal(
    (await payload.findByID({ collection: 'bears', id })).availability,
    'home',
  );
});

test('замена снимка в медиатеке обновляет опубликованный портрет и ставит сборку в очередь', async () => {
  const { id, photos } = await publishBear();
  const previous = await pendingJobs();
  const data = await sharp({ create: { width: 60, height: 80, channels: 3, background: 'red' } }).png().toBuffer();
  await payload.update({
    collection: 'media', id: typeof photos[0] === "number" ? photos[0] : photos[0].id, overrideAccess: false, user,
    data: { alt: 'Лёва в шапке' },
    file: { name: 'new.png', mimetype: 'image/png', data, size: data.length },
  });
  const bear = await payload.findByID({ collection: 'bears', id, depth: 1 });
  assert.equal(typeof bear.photos[0] === 'object' && bear.photos[0].alt, 'Лёва в шапке');
  assert.equal(typeof bear.photos[0] === 'object' && bear.photos[0].width, 60);
  assert.notDeepEqual(await pendingJobs(), previous);
});
