import { sqliteAdapter } from '@payloadcms/db-sqlite';
import { ru } from '@payloadcms/translations/languages/ru';
import { join, resolve } from 'node:path';
import { buildConfig, type Payload } from 'payload';
import { home, about } from './workshop.ts';
import { order } from './order.ts';
import { bears } from './bears.ts';

const dataDir = resolve(process.env.DATA_DIR ?? '.data');

export const editorConfig = (publish?: (payload: Payload) => Promise<void>) =>
  buildConfig({
    secret: process.env.PAYLOAD_SECRET ?? '',
    admin: {
      user: 'users',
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
    }),
    // Обработку изображений выполняет только Worker. Payload с sharp перекодирует WebP.
    globals: [home, about, order],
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
        access: { update: () => false, delete: () => false },
        upload: {
          staticDir: join(dataDir, 'media'),
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        },
        fields: [{ name: 'alt', type: 'text', label: 'Описание снимка' }],
      },
      bears,
    ],
    jobs: {
      access: { run: () => false },
      enableConcurrencyControl: true,
      tasks: [
        {
          slug: 'publish',
          concurrency: {
            key: () => 'storefront',
            exclusive: true,
            supersedes: true,
          },
          handler: async ({ req }) => {
            if (!publish) throw new Error('Публикацию выполняет только Worker');
            await publish(req.payload);
            return { output: {} };
          },
        },
      ],
    },
  });
export default editorConfig();
