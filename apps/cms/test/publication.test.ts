import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLocalReq } from 'payload';
import { testEditor } from './fixture.ts';

test('публикация, один автоматический повтор и ручной запуск доступны только редактору', async () => {
  let attempts = 0;
  const { payload } = await testEditor(async () => {
    if (++attempts <= 2) throw new Error('Ошибка сборки');
  });
  const user = await payload.create({
    collection: 'users',
    data: { email: 'editor@example.test', password: crypto.randomUUID() },
  });
  const api = async (method: 'get' | 'post', guest = false) => {
    const endpoint = payload.config.endpoints.find(
      (e) => e.path === '/publication' && e.method === method,
    )!;
    const req = await createLocalReq(
      { user: guest ? undefined : { ...user, collection: 'users' } },
      payload,
    );
    return endpoint.handler(req);
  };
  const status = async () => (await api('get')).json();
  const run = () => payload.jobs.run({ limit: 1, silent: true });
  assert.equal((await api('get', true)).status, 401);
  assert.equal((await api('post', true)).status, 401);
  assert.equal((await api('post')).status, 409);
  await payload.jobs.queue({ task: 'publish', input: {} });
  assert.deepEqual(await status(), { state: 'pending', lastSuccess: null });
  await run();
  assert.equal((await status()).state, 'pending');
  await run();
  await run();
  assert.equal(attempts, 2);
  assert.equal((await status()).state, 'failed');
  assert.equal((await api('post')).status, 202);
  assert.equal((await api('post')).status, 409);
  await run();
  const success = await status();
  assert.equal(success.state, 'success');
  assert.ok(Date.parse(success.lastSuccess));
  await payload.jobs.queue({ task: 'publish', input: {} });
  assert.deepEqual(await status(), {
    state: 'pending',
    lastSuccess: success.lastSuccess,
  });
});
