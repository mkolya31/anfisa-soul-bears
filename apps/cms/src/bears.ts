import { queuePublication } from './queuePublication.ts';
import { availabilityLabels } from '@atelier/public';
import { APIError } from 'payload';
import type { CollectionConfig, NumberFieldSingleValidation } from 'payload';

const filled = (value?: string | null) =>
  !!value?.trim() || 'Заполните это поле';
const price: NumberFieldSingleValidation = (value, { siblingData }) => {
  const { availability } = siblingData as { availability?: string };
  if (value == null && (!availability || availability === 'home')) return true;
  return (
    (typeof value === 'number' && Number.isFinite(value) && value > 0) ||
    'Укажите цену в рублях'
  );
};

export const bears: CollectionConfig = {
  slug: 'bears',
  labels: { singular: 'Мишка', plural: 'Мишки' },
  admin: {
    useAsTitle: 'name',
    components: { edit: { UnpublishButton: '/HideUnpublish.tsx' } },
    defaultColumns: ['name', 'availability', '_status'],
  },
  versions: { drafts: true },
  forceSelect: { _status: true },
  access: { delete: () => false },
  hooks: {
    beforeOperation: [
      ({ operation, args }) => {
        // Until #19 can retire static files, never report a successful unpublish.
        if (
          operation === 'update' &&
          (args.unpublishAllLocales ||
            (!args.draft && args.data?._status === 'draft'))
        ) {
          throw new APIError('Снятие с публикации пока недоступно', 403);
        }
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (doc._status === 'published')
          await queuePublication(req);
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      label: 'Имя',
      validate: filled,
    },
    {
      name: 'photos',
      type: 'upload',
      relationTo: 'media',
      filterOptions: { filename: { exists: true } },
      hasMany: true,
      required: true,
      label: 'Фотографии',
      admin: { description: 'Первая фотография станет портретом.' },
    },
    {
      name: 'birthMonth',
      type: 'select',
      required: true,
      label: 'Месяц рождения',
      options: [
        'январь',
        'февраль',
        'март',
        'апрель',
        'май',
        'июнь',
        'июль',
        'август',
        'сентябрь',
        'октябрь',
        'ноябрь',
        'декабрь',
      ].map((label, i) => ({ label, value: String(i + 1) })),
    },
    {
      name: 'birthYear',
      type: 'number',
      required: true,
      label: 'Год рождения',
      min: 1000,
      max: 9999,
      validate: (value?: number | null) =>
        (Number.isInteger(value) &&
          Number(value) >= 1000 &&
          Number(value) <= 9999) ||
        'Укажите год четырьмя цифрами',
    },
    {
      name: 'heightCm',
      type: 'number',
      required: true,
      label: 'Рост, см',
      min: 0.1,
    },
    {
      name: 'materials',
      type: 'text',
      required: true,
      label: 'Материалы',
      validate: filled,
    },
    {
      name: 'shortStory',
      type: 'textarea',
      required: true,
      label: 'Короткая история',
      validate: filled,
    },
    {
      name: 'availability',
      type: 'select',
      required: true,
      label: 'Доступность',
      options: Object.entries(availabilityLabels).map(([value, label]) => ({
        value,
        label,
      })),
    },
    { name: 'priceRub', type: 'number', label: 'Цена, ₽', validate: price },
  ],
};
