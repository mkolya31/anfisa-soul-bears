import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testEditor } from './fixture.ts';

test('Мишка на заказ сохраняется черновиком, публикация требует приветствие, портрет, пять записок и приглашение', async () => {
  const { payload } = await testEditor();
  const slug = 'order' as const;
  const data = {
    title: 'Мишка на заказ',
    greeting: 'Я сошью вашего мишку',
    portrait: 1,
    steps: Array.from({ length: 5 }, () => ({ title: 'Шаг', text: 'Текст' })),
    invitation: 'Напишите мне',
  };
  await payload.updateGlobal({
    slug,
    draft: true,
    data: { title: data.title },
  });
  const draft = await payload.create({
    collection: 'bears',
    draft: true,
    data: { name: 'Черновик' },
  });
  for (const invalid of [
    { examples: [draft.id] },
    { examples: [1, 2, 3, 4] },
    { title: ' ' },
    { greeting: '' },
    { portrait: undefined },
    { steps: data.steps.slice(1) },
    { steps: data.steps.map((s) => ({ ...s, text: ' ' })) },
    { steps: data.steps.map((s) => ({ ...s, title: '' })) },
    { invitation: ' ' },
  ]) {
    await assert.rejects(
      payload.updateGlobal({ slug, data: { ...data, ...invalid } }),
      { name: 'ValidationError' },
    );
  }
});
