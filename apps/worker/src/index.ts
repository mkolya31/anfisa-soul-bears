import { editorConfig } from '@atelier/cms';
import { setTimeout as wait } from 'node:timers/promises';
import { createLocalReq, getPayload } from 'payload';
import { publish } from './publish.ts';
import { reconcile, rollback } from './release.ts';

const payload = await getPayload({ config: editorConfig(publish) });
const command = process.argv[2];
const interrupted = {
  taskSlug: { equals: 'publish' },
  processing: { equals: true },
};
const maintenance = async () => {
  if (command === '--rollback') {
    await rollback();
    return;
  }
  if (command !== '--recover' && command !== '--enqueue')
    throw new Error('Неизвестная команда');
  const { totalDocs } = await payload.count({
    collection: 'payload-jobs',
    where: interrupted,
  });
  if (command === '--enqueue' && totalDocs)
    throw new Error('Сначала восстановите остановленную публикацию');
  if (command === '--recover') {
    const current = await reconcile();
    payload.logger.info('Проверена витрина ' + current);
  }
  const transactionID = await payload.db.beginTransaction();
  if (!transactionID) throw new Error('Нужна транзакция');
  const req = await createLocalReq({ req: { transactionID } }, payload);
  try {
    if (totalDocs)
      await payload.db.updateMany({
        collection: 'payload-jobs',
        req,
        where: interrupted,
        data: { processing: false },
      });
    await payload.jobs.queue({ task: 'publish', input: {}, req });
    await payload.db.commitTransaction(transactionID);
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID);
    throw error;
  }
};
if (command) {
  await maintenance().finally(() => payload.destroy());
} else {
  for (;;) {
    await payload.jobs.run({ limit: 1, processingOrder: '-id' });
    await wait(10000);
  }
}
