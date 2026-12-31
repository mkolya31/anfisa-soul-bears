import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('failed verification preserves rollback and both releases serve assets', (t) => {
  const project = 'rollback-' + randomUUID();
  const env = {
    ...process.env,
    EDITOR_PASSWORD: randomUUID(),
    PAYLOAD_SECRET: randomUUID(),
    STOREFRONT_PORT: '0',
  };
  const compose = (...args) =>
    // eslint-disable-next-line sonarjs/no-os-command-from-path -- Docker CLI
    execFileSync('docker', ['compose', '-p', project, ...args], {
      env,
      input: readFileSync(new URL('./rollback.mjs', import.meta.url)),
      stdio: ['pipe', 'inherit', 'inherit'],
    });
  t.after(() => compose('down', '--volumes', '--rmi', 'local'));
  compose('up', '-d', '--no-deps', 'nginx');
  compose('run', '--rm', '--build', 'init');
  compose(
    'run',
    '--rm',
    '--build',
    '--no-deps',
    '-T',
    '-w',
    '/atelier/apps/worker',
    'worker',
    'node',
    '--import',
    'tsx',
    '--input-type=module',
  );
});
