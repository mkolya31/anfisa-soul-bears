import { bearPath } from '@atelier/public';
import type { MetadataRoute } from 'next';
import { catalog } from '../catalog';

export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', ...catalog.bears.map(({ slug }) => bearPath(slug))];
  if (catalog.order) paths.push('/order/');
  return paths.map((path) => ({
    url: new URL(path, process.env.STOREFRONT_URL || 'http://localhost:8080')
      .href,
  }));
}
