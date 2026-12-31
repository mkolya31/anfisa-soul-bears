import { checkRecovery, checkRollback, publish } from './recovery.mjs';
import { checkAddresses } from './addresses.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

const fetch = async (url, options = {}) => {
  const response = await globalThis.fetch(url, {
    ...options,
    headers: { Connection: 'close', ...options.headers },
  });
  const readJson = response.json.bind(response);
  response.json = async () => {
    try {
      return await readJson();
    } catch (cause) {
      throw new Error(
        `${options.method ?? 'GET'} ${url}: HTTP ${response.status}, ошибка чтения JSON`,
        { cause },
      );
    }
  };
  return response;
};

const project = 'atelier-test-' + randomUUID();
const credentials = { email: 'editor@example.test', password: randomUUID() };
const env = {
  ...process.env,
  EDITOR_EMAIL: credentials.email,
  EDITOR_PASSWORD: credentials.password,
  PAYLOAD_SECRET: randomUUID(),
  CMS_PORT: '0',
  STOREFRONT_PORT: '0',
  STOREFRONT_URL: 'https://example.test',
};
const compose = (...args) =>
  // eslint-disable-next-line sonarjs/no-os-command-from-path -- Docker CLI из окружения разработчика
  execFileSync('docker', ['compose', '-p', project, ...args], {
    env,
    encoding: 'utf8',
    maxBuffer: 10_000_000,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
const urlFor = (service, port) =>
  // eslint-disable-next-line sonarjs/no-clear-text-protocols -- Compose слушает только 127.0.0.1
  'http://' + compose('port', service, port).trim();

const waitFor = async (url, pattern) => {
  const end = Date.now() + 120000;
  let last;
  while (Date.now() < end) {
    try {
      const response = await fetch(url);
      last = await response.text();
      if (response.ok && pattern.test(last)) return last;
    } catch (error) {
      last = error.message;
    }
    await delay(1000);
  }
  assert.fail(url + ' — ' + last?.slice(0, 400));
};

const waitForPublication = async (status, expected) => {
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    if ((await status()) === expected) return;
    await delay(1000);
  }
  assert.equal(await status(), expected);
};

const login = async (cms) => {
  await waitFor(cms + '/admin/login', /Payload/i);
  const response = await fetch(cms + '/api/users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  assert.equal(response.status, 200);
  const { token } = await response.json();
  return { Authorization: 'JWT ' + token };
};

const save = async (cms, auth, path, data) => {
  const response = await fetch(cms + '/api/bears' + path, {
    method: path.startsWith('/') ? 'PATCH' : 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  assert.ok(response.ok, response.status + ' ' + response.statusText);
  const result = await response.json();
  return result.doc;
};

const upload = async (cms, auth) => {
  const form = new FormData();
  // Снимок 30 × 40 с XMP, чтобы обнаружить перекодирование оригинала.
  const webp = Buffer.from(
    'UklGRnoAAABXRUJQVlA4WAoAAAAEAAAAHQAAJwAAVlA4IDoAAABwAwCdASoeACgAPm02l0ikIyIhJWgAgA2JZwDQvoAAMavheAAA/vCQo/43m81rW/yKRYvYRGteAAAAWE1QIBoAAAA8eG1wbWV0YT5wcml2YXRlPC94bXBtZXRhPg==',
    'base64',
  );
  form.append('file', new Blob([webp], { type: 'image/webp' }), 'private.webp');
  const response = await fetch(cms + '/api/media', {
    method: 'POST',
    headers: auth,
    body: form,
  });
  assert.ok(response.ok, response.status + ' ' + response.statusText);
  const result = await response.json();
  return { photo: result.doc, webp };
};

const denied = async (url, method = 'GET') => {
  const response = await fetch(url, { method });
  assert.ok(
    [401, 403, 404].includes(response.status),
    method + ' ' + url + ' ' + response.status,
  );
};

test('черновик → публикация → nginx без CMS → пересоздание контейнеров', async (t) => {
  t.after(() => compose('down', '--volumes', '--rmi', 'local'));
  try {
    compose('up', '-d', '--build');
    let cms = urlFor('cms', '3000');
    const site = process.env.TEST_RECOVERY
      ? 'https://' + compose('port', 'nginx', '8443').trim()
      : urlFor('nginx', '8080');
    const auth = await login(cms);
    const { id, webp, original, path, portrait, html } = await publish({
      cms,
      site,
      auth,
      denied,
      fetch,
      save,
      upload,
      waitFor,
    });
    if (process.env.TEST_RECOVERY)
      cms = await checkRecovery({
        urlFor,
        compose,
        project,
        env,
        cms,
        auth,
        save,
        login,
        waitFor,
        id,
        original,
        webp,
        path,
        portrait,
      });
    await waitFor(cms + '/admin/login', /Payload/i);
    const sale = await fetch(cms + '/api/bears/' + id + '/availability', {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ availability: 'home' }),
    });
    assert.equal(sale.status, 200);
    const sold = await waitFor(site + path, /Уже дома/);
    const status = async () => {
      const response = await fetch(cms + '/api/publication', {
        headers: auth,
      });
      return (await response.json()).state;
    };
    await waitForPublication(status, 'success');
    assert.equal(
      (await fetch(site + '/')).headers.get('cache-control'),
      'no-cache',
    );
    const css = html.match(/href="(\/_next\/static\/[^"]+\.css)"/)?.[1];
    assert.ok(css);
    assert.equal((await fetch(site + css)).status, 200);
    compose(
      'exec',
      '-T',
      'worker',
      'sh',
      '-c',
      'mv /data/media/private.webp /data/original',
    );
    await save(cms, auth, '/' + id, {
      shortStory: 'Любит лес.',
      _status: 'published',
    });
    await waitForPublication(status, 'failed');
    assert.equal(await (await fetch(site + path)).text(), sold);
    compose(
      'exec',
      '-T',
      'worker',
      'sh',
      '-c',
      'mv /data/original /data/media/private.webp',
    );
    assert.equal(
      (await fetch(cms + '/api/publication', { method: 'POST', headers: auth }))
        .status,
      202,
    );
    await waitForPublication(status, 'success');
    const restored = await waitFor(site + path, /Любит лес/);
    await save(cms, auth, '/' + id, {
      shortStory: 'Ждёт весну.',
      _status: 'published',
    });
    const deadline = Date.now() + 30000;
    while (
      !compose(
        'exec',
        '-T',
        'worker',
        'sh',
        '-c',
        'test ! -f /atelier/apps/storefront/snapshot.json || echo building',
      ).trim()
    ) {
      assert.ok(Date.now() < deadline);
      await delay(300);
    }
    compose('kill', 'worker');
    assert.equal(await (await fetch(site + path)).text(), restored);
    await save(cms, auth, '/' + id, {
      shortStory: 'Любит дождь.',
      _status: 'published',
    });
    compose(
      'run',
      '--rm',
      '--no-deps',
      'worker',
      'pnpm',
      '--filter',
      '@atelier/worker',
      'start',
      '--recover',
    );
    compose('up', '-d', 'worker');
    await waitForPublication(status, 'success');
    const updated = await waitFor(site + path, /Любит дождь/);
    assert.doesNotMatch(sold, /987654|987\s654|₽/);
    assert.doesNotMatch(
      await (await fetch(site + '/')).text(),
      /987654|987\s654|₽/,
    );
    compose('stop', 'cms', 'worker');
    if (process.env.TEST_RECOVERY)
      await checkRollback({
        compose,
        fetch,
        site,
        path,
        restored,
        portrait,
        css,
      });
    assert.equal((await fetch(site + '/no-such-page/')).status, 404);
    assert.equal((await fetch(site + '/')).status, 200);
    assert.equal(await (await fetch(site + path)).text(), updated);
    assert.equal(
      (await fetch(site + portrait)).headers.get('content-type'),
      'image/webp',
    );
    compose('up', '-d', '--force-recreate');
    assert.equal(
      await waitFor(urlFor('nginx', '8080') + path, /Уже дома/),
      updated,
    );
    const nextCms = urlFor('cms', '3000');
    const headers = await login(nextCms);
    const bear = await (
      await fetch(nextCms + '/api/bears/' + id, { headers })
    ).json();
    assert.equal(bear.name, 'Лёва');
    assert.equal(bear.priceRub, 987654);
    const bytes = await (
      await fetch(nextCms + original, { headers })
    ).arrayBuffer();
    assert.deepEqual(Buffer.from(bytes), webp);
    if (process.env.TEST_RECOVERY) return;
    await checkAddresses({
      fetch,
      compose,
      login,
      urlFor,
      save,
      waitFor,
      waitForPublication,
      nextCms,
      headers,
      id,
      path,
      live: urlFor('nginx', '8080'),
    });
  } catch (error) {
    t.diagnostic(
      compose('logs', '--tail', '30', 'cms', 'worker').slice(-20000),
    );
    throw error;
  }
});
