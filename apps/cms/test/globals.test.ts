import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testEditor } from './fixture.ts';

test('снятие раздела обновляет витрину, сохранение черновика пропускает обновление', async () => {
  const { payload } = await testEditor();
  const pendingJobs = async () =>
    (await payload.find({ collection: 'payload-jobs' })).docs.map(
      (job) => job.id,
    );
  const slug = 'home' as const;
  const data = { title: 'Home', greeting: 'Hello' };
  await payload.updateGlobal({ slug, data: { ...data, _status: 'published' } });
  const published = await pendingJobs();
  await payload.updateGlobal({ slug, draft: true, data: { title: 'Draft' } });
  assert.deepEqual(await pendingJobs(), published);
  assert.equal((await payload.findGlobal({ slug }))._status, 'published');
  await payload.updateGlobal({ slug, data: { _status: 'draft' } });
  assert.equal((await payload.findGlobal({ slug }))._status, 'draft');
  assert.notDeepEqual(await pendingJobs(), published);
  await payload.updateGlobal({ slug, data: { ...data, _status: 'published' } });
  const republished = await pendingJobs();
  await payload.updateGlobal({
    slug,
    draft: true,
    unpublishAllLocales: true,
    data: { _status: 'draft' },
  });
  assert.equal((await payload.findGlobal({ slug }))._status, 'draft');
  assert.notDeepEqual(await pendingJobs(), republished);
});
