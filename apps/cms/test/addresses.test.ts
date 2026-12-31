import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ValidationError } from 'payload';
import { bearWithPhoto, testEditor } from './fixture.ts';

const { payload } = await testEditor();

test('мастерица возвращается к черновику без фото, витрина не обновляется', async () => {
  const { id } = await payload.create({
    collection: 'bears',
    draft: true,
    data: { name: 'Лёва' },
  });
  const bear = await payload.findByID({ collection: 'bears', id, draft: true });
  assert.equal(bear.name, 'Лёва');
  assert.equal(bear.slug, 'lyova');
  assert.equal(bear._status, 'draft');
  assert.equal(
    (await payload.count({ collection: 'payload-jobs' })).totalDocs,
    0,
  );
});

test('адрес черновика занят, редактор предлагает свободный и проверяет формат', async () => {
  const draft = (slug: string) =>
    payload.create({
      collection: 'bears',
      draft: true,
      data: { name: 'Тёма', slug },
    });
  await draft('tyoma');
  await draft('tyoma-2');
  const error = (pattern: RegExp) => (exception: unknown) => {
    assert.ok(exception instanceof ValidationError);
    assert.match(exception.data.errors[0].message, pattern);
    return true;
  };
  await assert.rejects(draft('tyoma'), error(/tyoma-3/));
  for (const slug of ['Тёма', 'Tyoma', '../tyoma', '-', 'tyoma 2'])
    await assert.rejects(draft(slug), error(/латинские/));
});

test('после снятия и смены адреса старый адрес остаётся за мишкой', async () => {
  const { id, slug } = await payload.create({
    collection: 'bears',
    data: {
      ...(await bearWithPhoto(payload)),
      slug: 'lev',
      availability: 'home',
      _status: 'published',
    },
  });
  await payload.update({ collection: 'bears', id, data: { _status: 'draft' } });
  await payload.update({
    collection: 'bears',
    id,
    draft: true,
    data: { slug: 'lion' },
  });
  const restored = await payload.update({
    collection: 'bears',
    id,
    data: { slug: 'lion', _status: 'published' },
  });
  assert.ok(restored.previousSlugs?.some((item) => item.slug === slug));
  await assert.rejects(
    payload.create({
      collection: 'bears',
      draft: true,
      data: { name: 'Другой', slug },
    }),
    ValidationError,
  );
});
