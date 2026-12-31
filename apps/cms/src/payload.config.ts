import { sqliteAdapter } from '@payloadcms/db-sqlite';
import { ru } from '@payloadcms/translations/languages/ru';
import { join, resolve } from 'node:path';
import { buildConfig, type Payload } from 'payload';
import { home, about, information } from './workshop.ts';
import { queuePublication } from './queuePublication.ts';
import { publication } from './publication.ts';
import { order } from './order.ts';
import { bears } from './bears.ts';

const dataDir = resolve(process.env.DATA_DIR ?? '.data');

export const editorConfig = (
  publish?: (payload: Payload, id: number) => Promise<void>,
) =>
  buildConfig({
    serverURL: process.env.CMS_URL ?? '',
    secret: process.env.PAYLOAD_SECRET ?? '',
    admin: {
      user: 'users',
      components: {
        beforeDashboard: ['/PublicationStatus.tsx'],
        beforeNavLinks: ['/PublicationStatus.tsx'],
      },
      importMap: {
        baseDir: resolve('src'),
        importMapFile: resolve('src/app/admin/importMap.js'),
      },
    },
    i18n: { supportedLanguages: { ru }, fallbackLanguage: 'ru' },
    typescript: {
      outputFile: resolve('src/payload-types.ts'),
      autoGenerate: false,
    },
    db: sqliteAdapter({
      client: {
        url: process.env.DATABASE_URL ?? 'file:' + join(dataDir, 'atelier.db'),
      },
      autoIncrement: true,
      busyTimeout: 5000,
      // CMS читает сессию редактора одновременно с записью задания Worker.
      wal: process.env.NODE_ENV === 'production',
      transactionOptions: { behavior: 'immediate' },
    }),
    // Обработку изображений выполняет только Worker. Payload с sharp перекодирует WebP.
    globals: [home, about, information, order],
    collections: [
      {
        slug: 'users',
        auth: { maxLoginAttempts: 5 },
        access: { create: () => false, delete: () => false },
        fields: [],
      },
      {
        slug: 'media',
        labels: { singular: 'Фотография', plural: 'Медиатека' },
        access: { delete: () => false },
        hooks: {
          afterChange: [
            async ({ operation, req }) => {
              if (operation === 'update') await queuePublication(req);
            },
          ],
        },
        upload: {
          staticDir: join(dataDir, 'media'),
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        },
        fields: [{ name: 'alt', type: 'text', label: 'Описание снимка' }],
      },
      bears,
    ],
    endpoints: publication,
    jobs: {
      deleteJobOnComplete: false,
      access: { run: () => false, queue: () => false, cancel: () => false },
      enableConcurrencyControl: true,
      tasks: [
        {
          slug: 'publish',
          retries: 1,
          concurrency: {
            key: () => 'storefront',
            exclusive: true,
            supersedes: true,
          },
          handler: async ({ req, job }) => {
            if (!publish) throw new Error('Публикацию выполняет только Worker');
            await publish(req.payload, job.id);
            return { output: {} };
          },
        },
      ],
    },
  });
export default editorConfig();
