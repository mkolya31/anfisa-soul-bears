import { filled } from './publishing.ts';
import type { Bear } from './payload-types.ts';
import { queuePublication } from './queuePublication.ts';
import { availabilityLabels, validBearSlug } from '@atelier/public';
import { changeAvailability } from './changeAvailability.ts';
import { addDataAndFileToRequest, APIError, ValidationError } from 'payload';
import type { CollectionConfig, NumberFieldSingleValidation } from 'payload';

import { availableAddress, suggest } from './address.ts';

const invalid = (message: string) =>
  new ValidationError({ errors: [{ path: 'slug', message }] });

const checkConflict = (requested: unknown, free: string) => {
  if (requested && free !== requested)
    throw invalid('Адрес занят. Попробуйте ' + free);
};

const validateSlug = (slug: unknown) => {
  if (!validBearSlug(slug))
    throw invalid('Используйте строчные латинские буквы, цифры и дефисы');
};

const updatedAddresses = (
  published: Pick<Bear, 'id' | 'slug' | 'previousSlugs' | '_status'>,
  slug: Bear['slug'],
  unpublishing: boolean,
) => {
  const previous = published.slug || String(published.id);
  const history = (published.previousSlugs ?? []).filter(
    (item) => item.slug !== slug,
  );
  if (published._status === 'published' && (unpublishing || slug !== previous))
    history.push({ slug: previous });
  return history;
};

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
    defaultColumns: ['name', 'availability', '_status'],
  },
  versions: { drafts: true },
  forceSelect: { _status: true },
  access: { delete: () => false },
  endpoints: [
    {
      path: '/:id/availability',
      method: 'post',
      handler: async (req) => {
        const id = Number(req.routeParams?.id);
        if (!Number.isSafeInteger(id) || id < 1)
          throw new APIError('Укажите номер мишки', 400);
        await addDataAndFileToRequest(req);
        await changeAvailability(req, id, req.data?.availability);
        return Response.json({ availability: req.data?.availability });
      },
    },
  ],
  hooks: {
    beforeOperation: [
      async ({ operation, args, req }) => {
        if (
          operation !== 'update' ||
          (!args.unpublishAllLocales &&
            (args.draft || args.data?._status !== 'draft'))
        )
          return;
        if (!('id' in args) || !args.id)
          throw new APIError('Укажите номер мишки', 400);
        const draft = await req.payload.findByID({
          collection: 'bears',
          id: Number(args.id),
          req,
          depth: 0,
          draft: true,
        });
        args.data = { ...draft, _status: 'draft' };
        args.draft = false;
        req.context.unpublishBear = true;
      },
    ],
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        if (!data) return;
        const requested = data.slug ?? originalDoc?.slug;
        const slug = requested || (data.name?.trim() && suggest(data.name));
        if (!slug) return;
        validateSlug(slug);
        const free = await availableAddress(req, slug, originalDoc?.id);
        checkConflict(requested, free);
        data.slug = free;
      },
    ],
    beforeChange: [
      async ({ operation, originalDoc, data, req }) => {
        data.previousSlugs = [];
        if (operation !== 'update') {
          data.firstPublishedAt =
            data._status === 'published' ? new Date().toISOString() : null;
          return;
        }
        const published = await req.payload.findByID({
          collection: 'bears',
          id: originalDoc.id,
          req,
          depth: 0,
          select: {
            availability: true,
            _status: true,
            slug: true,
            previousSlugs: true,
            firstPublishedAt: true,
            createdAt: true,
          },
        });
        const firstPublication =
          data._status === 'published' ? new Date().toISOString() : null;
        data.firstPublishedAt =
          published.firstPublishedAt ??
          (published._status === 'published'
            ? published.createdAt
            : firstPublication);
        data.previousSlugs =
          data._status === 'published' || req.context.unpublishBear
            ? updatedAddresses(
                published,
                data.slug,
                Boolean(req.context.unpublishBear),
              )
            : (published.previousSlugs ?? []);
        // Открытая до бронирования форма может прислать старую доступность.
        if (published._status === 'published')
          data.availability = published.availability;
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (doc._status === 'published' || req.context.unpublishBear)
          await queuePublication(req);
      },
    ],
  },
  fields: [
    { name: 'firstPublishedAt', type: 'date', admin: { hidden: true } },
    {
      name: 'name',
      type: 'text',
      required: true,
      label: 'Имя',
      validate: filled,
    },
    {
      name: 'slug',
      label: 'Адрес',
      admin: { components: { Field: '/AddressField.tsx' } },
      type: 'text',
    },
    {
      name: 'previousSlugs',
      type: 'array',
      admin: { hidden: true },
      fields: [{ name: 'slug', type: 'text', required: true }],
    },
    {
      name: 'photos',
      type: 'upload',
      relationTo: 'media',
      filterOptions: { filename: { exists: true } },
      hasMany: true,
      required: true,
      label: 'Фотографии',
      admin: {
        isSortable: true,
        description: 'Первая фотография станет портретом.',
      },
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
      name: 'story',
      type: 'textarea',
      label: 'Полная история',
    },
    { name: 'description', type: 'textarea', label: 'Описание мишки' },
    { name: 'filling', type: 'text', label: 'Наполнитель' },
    { name: 'eyes', type: 'text', label: 'Глазки' },
    { name: 'joints', type: 'text', label: 'Крепления' },
    { name: 'accessories', type: 'text', label: 'Аксессуары' },
    {
      name: 'availability',
      type: 'select',
      required: true,
      label: 'Доступность',
      admin: {
        components: { Cell: '/AvailabilityCell.tsx' },
        description:
          'После первой публикации меняйте доступность в списке «Мишки».',
      },
      options: Object.entries(availabilityLabels).map(([value, label]) => ({
        value,
        label,
      })),
    },
    { name: 'priceRub', type: 'number', label: 'Цена, ₽', validate: price },
  ],
};
