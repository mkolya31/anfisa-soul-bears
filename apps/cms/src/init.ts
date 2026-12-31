import { getPayload } from 'payload';
import config from './payload.config.ts';

const payload = await getPayload({ config });
try {
  await payload.db.migrate();
  const { totalDocs } = await payload.count({ collection: 'users' });
  if (!totalDocs) {
    const { EDITOR_EMAIL: email, EDITOR_PASSWORD: password } = process.env;
    if (!email || !password)
      throw new Error('Укажите EDITOR_EMAIL и EDITOR_PASSWORD');
    await payload.create({ collection: 'users', data: { email, password } });
  }
} finally {
  await payload.destroy();
}
