import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

export const publish = async ({
  cms,
  site,
  auth,
  denied,
  fetch,
  save,
  upload,
  waitFor,
}) => {
  const { id } = await save(cms, auth, '?draft=true', {
    name: 'Лёва',
    _status: 'draft',
  });
  const { photo, webp } = await upload(cms, auth);
  const original = '/api/media/file/' + photo.filename;
  for (const path of [
    '/api/users',
    '/api/bears?draft=true',
    '/api/bears/' + id,
    '/api/bears/versions',
    '/api/media',
    original,
    '/api/payload-jobs',
    '/api/payload-jobs/run',
  ]) {
    await denied(cms + path);
  }
  await denied(cms + '/api/bears', 'POST');
  await denied(site + original);
  assert.equal((await fetch(site + '/bears/' + id + '/')).status, 404);
  await save(cms, auth, '/' + id, {
    name: 'Лёва',
    birthMonth: '5',
    birthYear: 2026,
    heightCm: 23,
    materials: 'Мохер',
    shortStory: 'Любит мёд.',
    availability: 'reserved',
    priceRub: 987654,
    photos: [photo.id],
    _status: 'published',
  });
  const html = await waitFor(site + '/', /Лёва/);
  const path = html.match(/href="(\/bears\/[^"]+\/)"/)?.[1];
  assert.ok(path);
  const detail = await waitFor(site + path, /Лёва/);
  assert.match(detail, /href="\/#collection"/);
  for (const page of [html, detail]) {
    const text = page
      .replaceAll(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
      .replaceAll(/<[^<>]+>/g, '')
      .replaceAll(/\s/g, '');
    for (const value of [
      'Лёва',
      'Любитмёд.',
      '23см',
      'Забронирован',
      '987654₽',
    ])
      assert.ok(text.includes(value), value);
    assert.doesNotMatch(page, /\/api\/|private\.webp|localhost:3000/);
  }
  const portrait = detail.match(/src="(\/photos\/[^"]+\.webp)"/)?.[1];
  assert.ok(portrait && html.includes(portrait));
  await denied(site + '/photos/' + photo.filename);
  await denied(cms + original);
  return { id, webp, original, path, portrait, html };
};

export const checkRecovery = async ({
  compose,
  project,
  env,
  cms,
  urlFor,
  auth,
  save,
  login,
  waitFor,
  id,
  original,
  webp,
  path,
  portrait,
}) => {
  const draft = await save(cms, auth, '?draft=true', {
    name: 'Черновик',
    _status: 'draft',
  });
  compose('stop', 'cms', 'worker');
  const backup = (projectName, ...args) =>
    execFileSync(process.env.PYTHON, ['deploy/backup.py', ...args], {
      env: { ...env, COMPOSE_PROJECT_NAME: projectName },
      encoding: 'utf8',
    }).trim();
  const key = backup(project, 'upgrade');
  const before = backup(project, 'inspect');
  compose('up', '-d', '--no-deps', 'cms');
  cms = urlFor('cms', '3000');
  await waitFor(cms + '/admin/login', /Payload/i);
  await save(cms, auth, '/' + draft.id + '?draft=true', {
    name: 'После копирования',
    _status: 'draft',
  });
  const actual = await (
    await fetch(cms + '/api/bears/' + draft.id + '?draft=true', {
      headers: auth,
    })
  ).json();
  compose('stop', 'cms');
  assert.notEqual(backup(project, 'inspect'), before);
  const replica = backup(project, 'restore', key);
  const run = (...args) => compose('-p', replica, ...args);
  // eslint-disable-next-line sonarjs/no-clear-text-protocols -- CMS доступна только на loopback
  const address = (name, port) => 'http://' + run('port', name, port).trim();
  try {
    assert.notEqual(replica, project);
    assert.equal(backup(replica, 'inspect'), before);
    const previous = (...args) =>
      // eslint-disable-next-line sonarjs/no-os-command-from-path -- Docker CLI из окружения разработчика
      execFileSync('docker', ['compose', '-p', replica, ...args], {
        env: { ...env, RECOVERY_IMAGE: process.env.RECOVERY_PREVIOUS },
      });
    previous(
      'up',
      '-d',
      '--no-deps',
      '--pull',
      'never',
      'nginx',
      'cms',
      'worker',
    );
    const previousSite = 'https://' + run('port', 'nginx', '8443').trim();
    const older = address('cms', '3000');
    const session = await login(older);
    const oldDraft = await (
      await fetch(older + '/api/bears/' + draft.id + '?draft=true', {
        headers: session,
      })
    ).json();
    assert.equal(oldDraft.name, 'Черновик');
    previous(
      'run',
      '--rm',
      '--no-deps',
      'worker',
      'pnpm',
      '--filter',
      '@atelier/worker',
      'start',
      '--enqueue',
    );
    await waitFor(previousSite + path, /Забронирован/);
    const oldRelease = (await fetch(previousSite + path)).headers.get(
      'x-release',
    );
    assert.ok(oldRelease);
    previous('stop', 'cms', 'worker');
    run('up', '-d', '--no-deps', 'cms', 'nginx');
    const restoredCms = address('cms', '3000');
    const restoredSite = 'https://' + run('port', 'nginx', '8443').trim();
    const headers = await login(restoredCms);
    const get = async (url) => await fetch(restoredCms + url, { headers });
    const saved = await (await get('/api/bears/' + id)).json();
    assert.equal(saved.priceRub, 987654);
    assert.equal(saved.availability, 'reserved');
    const unpublished = await (
      await get('/api/bears/' + draft.id + '?draft=true')
    ).json();
    assert.equal(unpublished.name, 'Черновик');
    assert.equal(actual.name, 'После копирования');
    const replayed = await save(
      restoredCms,
      headers,
      '/' + draft.id + '?draft=true',
      {
        name: actual.name,
        _status: 'draft',
      },
    );
    assert.equal(replayed.name, actual.name);
    assert.deepEqual(
      Buffer.from(await (await get(original)).arrayBuffer()),
      webp,
    );
    run(
      'run',
      '--rm',
      '--no-deps',
      'worker',
      'pnpm',
      '--filter',
      '@atelier/worker',
      'start',
      '--enqueue',
    );
    run('up', '-d', '--no-deps', 'worker');
    const deadline = Date.now() + 120000;
    while (
      (await fetch(restoredSite + path)).headers.get('x-release') === oldRelease
    ) {
      assert.ok(Date.now() < deadline);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    const recovered = await waitFor(restoredSite + path, /Забронирован/);
    assert.match(
      recovered
        .split('<')
        .map((part) => part.slice(part.indexOf('>') + 1))
        .join(''),
      /987\s?654/,
    );
    assert.ok(recovered.includes(portrait));
    assert.equal((await fetch(restoredSite + portrait)).status, 200);
    assert.doesNotMatch(recovered, /Черновик/);
  } finally {
    run('down', '-v');
  }

  compose('up', '-d', '--no-deps', 'cms', 'worker');
  return urlFor('cms', '3000');
};
export const checkRollback = async ({
  compose,
  fetch,
  site,
  path,
  restored,
  portrait,
  css,
}) => {
  compose(
    'run',
    '--rm',
    '--no-deps',
    'worker',
    'pnpm',
    '--filter',
    '@atelier/worker',
    'start',
    '--rollback',
  );
  assert.equal(await (await fetch(site + path)).text(), restored);
  assert.equal((await fetch(site + portrait)).status, 200);
  assert.equal((await fetch(site + css)).status, 200);
  compose(
    'run',
    '--rm',
    '--no-deps',
    'worker',
    'pnpm',
    '--filter',
    '@atelier/worker',
    'start',
    '--rollback',
  );
};
