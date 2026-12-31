import { bearPath } from '@atelier/public';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import type { Snapshot } from '@atelier/public';

const localPath = (ref: string) => {
  if (!ref.startsWith('/') || ref.startsWith('//')) return;
  const path = decodeURIComponent(ref.split(/[?#]/)[0]);
  if (path.includes('..') || path.includes('\\'))
    throw new Error('Неверный путь');
  return path;
};
const validateLink = async (root: string, path: string) => {
  const file = join(root, path, path.endsWith('/') ? 'index.html' : '');
  const info = await stat(file);
  if (!info.isFile() || !info.size) throw new Error('Неверная ссылка ' + path);
};
const checkCanonical = (page: string, html: string) => {
  if (page.startsWith('/order/')) {
    const canonical = new URL(
      '/order/',
      process.env.STOREFRONT_URL || 'http://localhost:8080',
    );
    if (!html.includes('rel="canonical" href="' + canonical.href + '"'))
      throw new Error('Неверный канонический адрес заказа ' + page);
  }
};
const validatePages = async (root: string, pages: string[]) => {
  const links = new Set<string>();
  for (const page of pages) {
    const html = await readFile(join(root, page, 'index.html'), 'utf8');
    checkCanonical(page, html);
    if (!html.includes('<html') || !html.includes('</html>'))
      throw new Error('Неполная страница ' + page);
    const references = Array.from(
      html.matchAll(/\b(?:src|href)="([^"]+)"/g),
      (m) => m[1],
    );
    if (
      page === '/' &&
      pages
        .slice(1)
        .some(
          (path) => !path.startsWith('/order/') && !references.includes(path),
        )
    )
      throw new Error('Пропущена ссылка на мишку');
    for (const ref of references) {
      const path = localPath(ref);
      if (path) links.add(path);
    }
  }
  for (const path of links) await validateLink(root, path);
};
export const validate = async (root: string, data: Snapshot) => {
  await validatePages(root, [
    '/',
    ...data.bears.map((b) => bearPath(b.slug)),
    ...(data.order
      ? ['/order/', ...data.bears.map((bear) => '/order/' + bear.id + '/')]
      : []),
  ]);
  const photos = data.bears.flatMap((bear) => bear.photos);
  if (data.about) photos.push(data.about.photo);
  if (data.order) {
    photos.push(data.order.portrait);
    for (const step of data.order.steps)
      if (step.photo) photos.push(step.photo);
  }
  for (const photo of photos) {
    const bytes = await readFile(join(root, photo.src));
    const hash = createHash('sha256').update(bytes).digest('hex');
    if (photo.src !== '/photos/' + hash + '.webp')
      throw new Error('Повреждено фото');
  }
};
