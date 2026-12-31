import { execFile } from 'node:child_process';
import { chmod, cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import type { Payload } from 'payload';
import { snapshot } from './snapshot.ts';
import { activate, releases } from './release.ts';
import { validate } from './validate.ts';

const storefront = resolve(import.meta.dirname, '../../storefront');
export const publish = async (payload: Payload, id: number) => {
  const stage = await mkdtemp(join(releases, 'site-'));
  const root = join(stage, 'public');
  const input = join(storefront, 'snapshot.json');
  try {
    const data = await snapshot(payload, root);
    await writeFile(input, JSON.stringify(data));
    await promisify(execFile)('pnpm', ['build'], {
      cwd: storefront,
      timeout: 90000,
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        NODE_ENV: 'production',
        NEXT_TELEMETRY_DISABLED: '1',
        STOREFRONT_URL: process.env.STOREFRONT_URL,
        TELEGRAM_USERNAME: process.env.TELEGRAM_USERNAME,
        CONTACT_PHONE: process.env.CONTACT_PHONE,
      },
    });
    await cp(join(storefront, 'out'), root, { recursive: true });
    if (!data.bears.length)
      await rm(join(root, 'bears'), { recursive: true, force: true });
    await chmod(stage, 0o755);
    await validate(root, data);
    await activate(payload, id, basename(stage), data);
  } finally {
    await rm(input, { force: true });
  }
};
