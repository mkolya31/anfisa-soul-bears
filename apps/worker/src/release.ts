import { bearPath, validBearSlug } from '@atelier/public';
import {
  readFile,
  readlink,
  readdir,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import type { Snapshot } from '@atelier/public';
import type { Payload } from 'payload';

export const releases = '/releases';
const file = (name: string) => join(releases, name);
const link = async (name: string, target: string) => {
  const tmp = file(name + '.tmp');
  await rm(tmp, { force: true });
  await symlink(target, tmp);
  await rename(tmp, file(name));
};

const control = async (action: 'check' | 'reload', release: string) => {
  const token = crypto.randomUUID();
  await writeFile(
    file('request.tmp'),
    action + ' ' + release + ' ' + token + '\n',
  );
  await rename(file('request.tmp'), file('request'));
  for (let i = 0; i < 50; i++) {
    await wait(100);
    const result = await readFile(file(token), 'utf8').catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      return '';
    });
    if (!result) continue;
    await rm(file(token));
    if (result.trim() === 'ok') return;
    throw new Error('nginx отклонил конфигурацию');
  }
  throw new Error('nginx не ответил');
};

const config = async (release: string, previous: string, data: Snapshot) => {
  const template = await readFile(file('bootstrap/nginx.conf'), 'utf8');
  const slugs = new Set(data.bears.map((b) => b.slug));
  if (slugs.size !== data.bears.length || ![...slugs].every(validBearSlug))
    throw new Error('Неверный адрес мишки');
  const routes = Object.entries(data.redirects ?? {}).map(([from, to], i) => {
    if (!validBearSlug(from) || slugs.has(from) || !slugs.has(to))
      throw new Error('Неверное перенаправление');
    // try_files выполняется после Basic Auth, а return в обычном location обходит проверку.
    return `location ~ ^${bearPath(from)}?$ { try_files /reserved-path @moved${i}; }
    location @moved${i} { return 301 ${bearPath(to)}; }`;
  });
  return template.replace(
    'root /releases/bootstrap/public;',
    `root /releases/${release}/public;
        add_header X-Release ${release} always;
        location ^~ /photos/ { try_files $uri @previous; }
        location ^~ /_next/static/ { try_files $uri @previous; }
        location @previous { root /releases/${previous}/public; try_files $uri =404; }
        ${data.order ? 'location ~ ^/order/[a-zA-Z0-9_-]+/?$ { try_files $uri/ /order/index.html; }' : ''}
        ${routes.join('\n')}`,
  );
};

const probeHeaders = async () => {
  const headers: Record<string, string> = {};
  if (process.env.PREVIEW_AUTH_FILE) {
    const value = await readFile(process.env.PREVIEW_AUTH_FILE, 'utf8');
    const credentials = value.trim().match(/^user = "([^"]+)"$/)?.[1];
    if (!credentials) throw new Error('Неверный формат preview.curl');
    headers.Authorization =
      'Basic ' + Buffer.from(credentials).toString('base64');
  }
  return headers;
};
const verify = async (release: string) => {
  // eslint-disable-next-line sonarjs/no-clear-text-protocols -- локальная сеть Compose
  const url = process.env.PROBE_URL ?? 'http://nginx:8080';
  const headers = await probeHeaders();
  const page =
    release === 'bootstrap'
      ? null
      : await readFile(file(release + '/public/index.html'));
  for (let i = 0; i < 25; i++) {
    const response = await fetch(url + '/', {
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(3000),
    });
    const bytes = Buffer.from(await response.arrayBuffer());
    if (
      page
        ? response.ok &&
          response.headers.get('X-Release') === release &&
          bytes.equals(page)
        : response.status === 404
    )
      return;
    await wait(200);
  }
  throw new Error('Витрина не отдала новый выпуск');
};

const prune = async (current: string, previous: string) => {
  for (const name of await readdir(releases)) {
    if (
      /^site-[a-zA-Z0-9]+$/.test(name) &&
      name !== current &&
      name !== previous
    )
      await rm(file(name), { recursive: true, force: true });
  }
};

export const activate = async (
  payload: Payload,
  id: number,
  release: string,
  data: Snapshot,
) => {
  const previous = await readlink(file('current'));
  await writeFile(
    file(release + '/nginx.conf'),
    await config(release, previous, data),
  );
  await control('check', release);
  const transactionID = await payload.db.beginTransaction();
  if (!transactionID) throw new Error('Нужна транзакция');
  try {
    const { totalDocs } = await payload.count({
      collection: 'payload-jobs',
      req: { transactionID },
      where: { taskSlug: { equals: 'publish' }, id: { greater_than: id } },
    });
    if (totalDocs) throw new Error('Есть более свежая публикация');
    await link('pending', previous);
    await link('current', release);
    await payload.db.commitTransaction(transactionID);
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID);
    throw error;
  }
  try {
    await control('reload', release);
    await verify(release);
    await writeFile(file(release + '/verified'), String(id));
  } catch (error) {
    await link('current', previous);
    await control('reload', previous);
    await verify(previous);
    await rm(file('pending'));
    throw error;
  }
  await rename(file('pending'), file('previous'));
  await prune(release, previous).catch((error) => payload.logger.error(error));
};

export const rollback = async () => {
  const current = await readlink(file('current'));
  const previous = await readlink(file('previous'));
  for (const release of [current, previous]) {
    if (
      !/^site-[a-zA-Z0-9]+$/.test(release) ||
      !(await readFile(file(release + '/verified'), 'utf8'))
    )
      throw new Error('Нужны два проверенных выпуска');
  }
  if (previous === current) throw new Error('Нет предыдущего выпуска');
  const path = file(previous + '/nginx.conf');
  const config = await readFile(path, 'utf8');
  const updated = config.replace(
    /location @previous \{ root \/releases\/[^/]+\/public;/,
    'location @previous { root /releases/' + current + '/public;',
  );
  await writeFile(path + '.tmp', updated);
  await rename(path + '.tmp', path);
  await control('check', previous);
  await link('current', previous);
  try {
    await control('reload', previous);
    await verify(previous);
    await link('previous', current);
  } catch (error) {
    await link('current', current);
    await control('reload', current);
    await verify(current);
    throw error;
  }
};

export const reconcile = async () => {
  let current = await readlink(file('current'));
  const pending = await readlink(file('pending')).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  });
  if (current !== 'bootstrap') {
    const verified = await readFile(file(current + '/verified'), 'utf8').catch(
      (error) => {
        if (error.code !== 'ENOENT') throw error;
        return '';
      },
    );
    if (!verified) {
      current = pending ?? (await readlink(file('previous')));
      await link('current', current);
    }
  }
  await control('reload', current);
  await verify(current);
  if (pending === current) await rm(file('pending'));
  else if (pending) await rename(file('pending'), file('previous'));
  return current;
};
