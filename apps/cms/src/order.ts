import { queuePublication } from './queuePublication.ts';
import type { GlobalConfig } from 'payload';

const filled = (value?: string | null) =>
  !!value?.trim() || 'Заполните это поле';

export const order: GlobalConfig = {
  slug: 'order',
  label: 'Мишка на заказ',
  hooks: {
    afterChange: [
      async ({ doc, req }) => {
        if (doc._status === 'published') await queuePublication(req);
      },
    ],
  },
  versions: { drafts: true },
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
      name: 'portrait',
      type: 'upload',
      relationTo: 'media',
      label: 'Главное фото',
      required: true,
    },
    { name: 'priceRub', type: 'number', label: 'Цена от, ₽', min: 1 },
    { name: 'duration', type: 'text', label: 'Срок изготовления' },
    {
      name: 'note',
      type: 'textarea',
      label: 'Записка о загруженности',
      admin: { description: 'Заменяет срок у первой кнопки Telegram.' },
    },
    {
      name: 'steps',
      type: 'array',
      label: 'Как рождается ваш мишка',
      required: true,
      minRows: 5,
      maxRows: 5,
      defaultValue: [
        {
          title: 'Напишите мне',
          text: 'Мне достаточно одной идеи. Если у вас есть желаемая дата, расскажите о ней.',
        },
        {
          title: 'Обсудим идею',
          text: 'Вместе выберем образ и характер мишки, материалы, цвета и аксессуары. Можете показать мне картинку или мишку из альбома.',
        },
        {
          title: 'Я создаю вашего мишку',
          text: 'Когда мы согласуем детали, я сошью мишку вручную. По ходу работы расскажу, как проявляется его характер.',
        },
        {
          title: 'Фото, упаковка и отправка',
          text: 'Я пришлю фото и видео, покажу упаковку, паспорт с именем и историей мишки и всё, что положу в коробку. Договоримся об отправке.',
        },
        {
          title: 'Ваш особенный мишка уже с вами',
          text: 'Вот и настало время вашей встречи! Спасибо, что доверили мне создание вашего мишки.',
        },
      ],
      fields: [
        {
          name: 'title',
          type: 'text',
          label: 'Заголовок',
          required: true,
          validate: filled,
        },
        {
          name: 'text',
          type: 'textarea',
          label: 'Текст',
          required: true,
          validate: filled,
        },
        { name: 'photo', type: 'upload', relationTo: 'media', label: 'Фото' },
      ],
    },
    {
      name: 'examples',
      type: 'relationship',
      relationTo: 'bears',
      label: 'Для вдохновения',
      hasMany: true,
      maxRows: 3,
      filterOptions: { _status: { equals: 'published' } },
      validate: async (ids, { req, event }) => {
        if (!ids?.length) return true;
        if (ids.length > 3 || new Set<unknown>(ids).size !== ids.length)
          return 'Выберите до трёх разных мишек';
        if (event === 'onChange') return true;
        const { totalDocs } = await req.payload.count({
          collection: 'bears',
          req,
          where: { id: { in: ids }, _status: { equals: 'published' } },
        });
        return totalDocs === ids.length || 'Выберите опубликованных мишек';
      },
    },
    {
      name: 'invitation',
      type: 'textarea',
      label: 'Заключительное приглашение',
      required: true,
      validate: filled,
    },
  ],
};
