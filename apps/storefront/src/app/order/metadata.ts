import { catalog } from '../../catalog';
export const orderMetadata = {
  title: 'Мишка Тедди на заказ — Anfisa Soul Bears',
  description: catalog.order?.greeting,
  alternates: {
    canonical: new URL(
      '/order/',
      process.env.STOREFRONT_URL || 'http://localhost:8080',
    ).href,
  },
};
