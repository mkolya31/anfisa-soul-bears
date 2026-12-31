import assert from 'node:assert/strict';

export const checkAddresses = async ({
  compose,
  login,
  urlFor,
  save,
  fetch,
  waitFor,
  waitForPublication,
  nextCms,
  headers,
  id,
  path,
  live,
}) => {
  const status = async (cms = nextCms, auth = headers) => {
    const response = await fetch(cms + '/api/publication', { headers: auth });
    return (await response.json()).state;
  };
  const publish = async (data) => {
    await waitForPublication(status, 'success');
    await save(nextCms, headers, '/' + id, { ...data, _status: 'published' });
    await waitForPublication(status, 'success');
  };
  await publish({ slug: 'lev' });
  await waitFor(live + '/bears/lev/', /Уже дома/);
  await publish({ slug: 'lion' });
  await waitFor(live + '/bears/lion/', /Уже дома/);
  await publish({ shortStory: 'Любит солнце.' });
  const current = await waitFor(live + '/bears/lion/', /Любит солнце/);
  assert.match(
    current,
    /rel="canonical" href="https:\/\/example.test\/bears\/lion\/"/,
  );
  const sitemap = await (await fetch(live + '/sitemap.xml')).text();
  assert.deepEqual(sitemap.match(/<loc>[^<]*\/bears\/[^<]+/g), [
    '<loc>https://example.test/bears/lion/',
  ]);
  compose('stop', 'cms', 'worker');
  for (const old of [path, '/bears/lev/']) {
    const moved = await fetch(live + old, { redirect: 'manual' });
    assert.equal(moved.status, 301);
    const destination = new URL(moved.headers.get('location'), live);
    assert.equal(destination.pathname, '/bears/lion/');
    assert.equal(
      (await fetch(destination, { redirect: 'manual' })).status,
      200,
    );
  }
  compose('up', '-d', '--force-recreate', 'cms', 'worker');
  const restarted = urlFor('cms', '3000');
  const session = await login(restarted);
  await save(restarted, session, '/' + id, { _status: 'draft' });
  await waitForPublication(() => status(restarted, session), 'success');
  await waitFor(
    live + '/sitemap.xml',
    /<loc>https:\/\/example.test\/<\/loc>\s*<\/url>\s*<\/urlset>/,
  );
  for (const address of [path, '/bears/lev/', '/bears/lion/', '/bears/empty/'])
    assert.equal(
      (await fetch(live + address, { redirect: 'manual' })).status,
      404,
    );
};
