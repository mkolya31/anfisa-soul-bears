import type { Endpoint, PayloadRequest } from 'payload';
import { queuePublication } from './queuePublication.ts';

const latest = async (req: PayloadRequest, successful = false) => {
  const { docs } = await req.payload.find({
    collection: 'payload-jobs',
    req,
    depth: 0,
    limit: 1,
    sort: '-id',
    where: {
      taskSlug: { equals: 'publish' },
      ...(successful ? { completedAt: { exists: true } } : {}),
    },
  });
  return docs[0];
};

const publicationState = (job: Awaited<ReturnType<typeof latest>>) => {
  if (!job) return 'idle';
  if (job.hasError) return 'failed';
  if (job.completedAt) return 'success';
  return 'pending';
};

export const publication: Endpoint[] = [
  {
    path: '/publication',
    method: 'get',
    handler: async (req) => {
      if (!req.user) return new Response(null, { status: 401 });
      const job = await latest(req);
      const state = publicationState(job);
      const lastSuccess =
        job?.completedAt ?? (await latest(req, true))?.completedAt ?? null;
      return Response.json(
        { state, lastSuccess },
        { headers: { 'Cache-Control': 'private, no-store' } },
      );
    },
  },
  {
    path: '/publication',
    method: 'post',
    handler: async (req) => {
      if (!req.user) return new Response(null, { status: 401 });
      const { db } = req.payload;
      const transactionID = await db.beginTransaction();
      if (!transactionID) throw new Error('Нужна транзакция');
      req.transactionID = transactionID;
      try {
        const failed = (await latest(req))?.hasError;
        if (failed) await queuePublication(req);
        await db.commitTransaction(transactionID);
        return new Response(null, { status: failed ? 202 : 409 });
      } catch (error) {
        await db.rollbackTransaction(transactionID);
        throw error;
      } finally {
        delete req.transactionID;
      }
    },
  },
];
