import { notFound } from 'next/navigation';
import { catalog } from '../../catalog';
import { OrderPage } from '../../OrderPage';

export const metadata = {
  title: 'Мишка Тедди на заказ — Anfisa Soul Bears',
  description: catalog.order?.greeting,
  alternates: {
    canonical: new URL(
      '/order/',
      process.env.STOREFRONT_URL || 'http://localhost:8080',
    ),
  },
};

const Page = () =>
  catalog.order ? (
    <OrderPage
      order={catalog.order}
      terms={catalog.information?.terms ?? catalog.workshop?.terms}
    />
  ) : (
    notFound()
  );

export default Page;
