import type { PayloadRequest } from 'payload';

export const queuePublication = (req: PayloadRequest) =>
  req.payload.jobs.queue({ task: 'publish', input: {}, req });
