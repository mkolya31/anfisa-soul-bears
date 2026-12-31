import type { GlobalConfig } from 'payload';
import { queuePublication } from './queuePublication.ts';
export const filled = (value?: string | null) =>
  !!value?.trim() || 'Заполните это поле';
export const publishing: Pick<GlobalConfig, 'hooks' | 'versions'> = {
  versions: { drafts: true },
  hooks: {
    beforeOperation: [
      ({ args, context, operation }) => {
        if (operation !== 'update') return;
        if (args.unpublishAllLocales) args.draft = false;
        context.unpublishSection =
          !args.draft && args.data?._status === 'draft';
      },
    ],
    afterChange: [
      async ({ doc, req, context }) => {
        if (doc._status === 'published' || context.unpublishSection)
          await queuePublication(req);
      },
    ],
  },
};
