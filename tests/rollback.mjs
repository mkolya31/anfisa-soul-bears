import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { activate, rollback } from './src/release.ts';
import { editorConfig } from '../cms/src/payload.config.ts';
import { getPayload } from 'payload';

// eslint-disable-next-line sonarjs/no-clear-text-protocols -- Compose
const url = 'http://nginx:8080';
const read = async (path = '/') => (await fetch(url + path)).text();
const payload = await getPayload({ config: editorConfig() });
try {
  const publish = async (name, id) => {
    const root = '/releases/' + name + '/public';
    await mkdir(root + '/photos', { recursive: true });
    await mkdir(root + '/_next/static', { recursive: true });
    await writeFile(root + '/index.html', name);
    await writeFile(root + '/photos/' + name + '.webp', name);
    await writeFile(root + '/_next/static/' + name + '.css', name);
    await activate(payload, id, name, { bears: [] });
  };
  await publish('site-A', 1);
  await publish('site-B', 2);
  process.env.PROBE_URL = url + '/missing';
  await assert.rejects(publish('site-C', 3), /выпуск/);
  delete process.env.PROBE_URL;
  assert.equal(await read(), 'site-B');
  await rollback();
  assert.equal(await read(), 'site-A');
  assert.equal(await read('/photos/site-B.webp'), 'site-B');
  assert.equal(await read('/_next/static/site-B.css'), 'site-B');
  await rollback();
  assert.equal(await read(), 'site-B');
  assert.equal(await read('/photos/site-A.webp'), 'site-A');
  assert.equal(await read('/_next/static/site-A.css'), 'site-A');
} finally {
  await payload.destroy();
}
