import { queuePublication } from './queuePublication.ts';
import { availabilityLabels } from '@atelier/public';
import {
  APIError,
  commitTransaction,
  Forbidden,
  initTransaction,
  killTransaction,
  type PayloadRequest,
} from 'payload';

const checkAvailability = (req: PayloadRequest, availability: unknown) => {
  if (req.user?.collection !== 'users') throw new Forbidden();
  if (
    typeof availability !== 'string' ||
    !Object.hasOwn(availabilityLabels, availability)
  )
    throw new APIError('Выберите доступность', 400);
};

export const changeAvailability = async (
  req: PayloadRequest,
  id: number,
  availability: unknown,
) => {
  checkAvailability(req, availability);
  const { payload } = req;
  const commit = await initTransaction(req);
  try {
    const bear = await payload.findByID({
      collection: 'bears',
      id,
      req,
      depth: 0,
      overrideAccess: false,
    });
    if (bear._status !== 'published')
      throw new APIError('Сначала опубликуйте мишку', 400);
    if (availability !== 'home' && !bear.priceRub)
      throw new APIError('Укажите цену в рублях и опубликуйте мишку', 400);
    if (availability !== bear.availability) {
      // Обычная публикация берёт поля из последнего черновика. Меняем
      // только доступность в публичной записи и в версии для редактора.
      await payload.db.updateOne({
        collection: 'bears',
        id,
        req,
        data: { availability },
      });
      const {
        docs: [latest],
      } = await payload.findVersions({
        collection: 'bears',
        req,
        depth: 0,
        limit: 1,
        where: { parent: { equals: id }, latest: { equals: true } },
      });
      await payload.db.updateVersion({
        collection: 'bears',
        req,
        id: latest.id,
        versionData: { version: { ...latest.version, availability } },
      });
      await queuePublication(req);
    }
    if (commit) await commitTransaction(req);
  } catch (error) {
    if (commit) await killTransaction(req);
    throw error;
  }
};
