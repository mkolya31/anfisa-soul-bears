import { execFile } from 'node:child_process';
import {
  access,
  chmod,
  cp,
  mkdtemp,
  readlink,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import type { Payload } from 'payload';
import { snapshot } from './snapshot.ts';

const storefront = resolve(import.meta.dirname, '../../storefront');
const releases = '/releases';
const current = join(releases, 'current');

const activate = async (release: string) => {
  const previous = await readlink(current).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  const link = release + '.link';
  await symlink(basename(release), link);
  await rename(link, current);
  if (previous && /^site-[a-zA-Z0-9]+$/.test(previous)) {
    await rm(join(releases, previous), { recursive: true, force: true });
  }
};

export const publish = async (payload: Payload) => {
  const stage = await mkdtemp(join(releases, 'site-'));
  const input = join(storefront, 'snapshot.json');
  try {
    const data = await snapshot(payload, stage);
    await writeFile(input, JSON.stringify(data));
    await promisify(execFile)('pnpm', ['build'], {
      cwd: storefront,
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        STOREFRONT_URL: process.env.STOREFRONT_URL,
        TELEGRAM_USERNAME: process.env.TELEGRAM_USERNAME,
        CONTACT_PHONE: process.env.CONTACT_PHONE,
        NODE_ENV: 'production',
        NEXT_TELEMETRY_DISABLED: '1',
      },
    });
    await cp(join(storefront, 'out'), stage, { recursive: true });
    if (!data.bears.length)
      await rm(join(stage, 'bears'), { recursive: true, force: true });
    await chmod(stage, 0o755);
    await access(join(stage, 'index.html'));
    if (data.order) await access(join(stage, 'order', 'index.html'));
    for (const bear of data.bears)
      await access(join(stage, 'bears', bear.slug, 'index.html'));
  } catch (error) {
    await rm(stage, { recursive: true, force: true });
    throw error;
  } finally {
    await rm(input, { force: true });
  }
  await activate(stage);
};
