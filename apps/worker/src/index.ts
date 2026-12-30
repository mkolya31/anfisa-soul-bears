import { editorConfig } from '@atelier/cms';
import { setTimeout as wait } from 'node:timers/promises';
import { getPayload } from 'payload';
import { publish } from './publish.ts';

const payload = await getPayload({ config: editorConfig(publish) });
for (;;) {
  await payload.jobs.run({ limit: 1 });
  await wait(10000);
}
