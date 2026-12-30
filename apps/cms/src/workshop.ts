import type { GlobalConfig } from 'payload';
import { queuePublication } from './queuePublication.ts';
const filled = (value?: string | null) =>
  !!value?.trim() || 'Заполните это поле';
const publishing: Pick<GlobalConfig, 'hooks' | 'versions'> = {
  versions: { drafts: true },
  hooks: {
    afterChange: [
      async ({ doc, req }) => {
        if (doc._status === 'published') await queuePublication(req);
      },
    ],
  },
};

export const home: GlobalConfig = {
  ...publishing,
  slug: 'home',
  label: 'Главная',
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Заголовок',
      required: true,
      validate: filled,
    },
    {
      name: 'greeting',
      type: 'textarea',
      label: 'Приветствие',
      required: true,
      validate: filled,
    },
    {
      name: 'terms',
      type: 'textarea',
      label: 'Покупка и доставка по России',
      required: true,
      validate: filled,
      admin: {
        description:
          'Этот текст также виден у свободных мишек и на странице заказа.',
      },
    },
  ],
};

export const about: GlobalConfig = {
  ...publishing,
  slug: 'about',
  label: 'Обо мне',
  fields: [
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
      required: true,
      label: 'Фото мастерицы или мастерской',
    },
    {
      name: 'paragraphs',
      type: 'array',
      required: true,
      minRows: 2,
      maxRows: 4,
      label: 'Рассказ от первого лица',
      fields: [
        {
          name: 'text',
          type: 'textarea',
          label: 'Абзац',
          required: true,
          validate: filled,
        },
      ],
    },
  ],
};
