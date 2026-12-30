import type { Snapshot } from '@atelier/public';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const catalog: Snapshot = JSON.parse(
  readFileSync(join(process.cwd(), 'snapshot.json'), 'utf8'),
);
