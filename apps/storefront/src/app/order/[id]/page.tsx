import { notFound } from 'next/navigation';
import { catalog } from '../../../catalog';
import { OrderPage } from '../../../OrderPage';

import { orderMetadata } from '../metadata';

export const metadata = orderMetadata;

export const generateStaticParams = () =>
  catalog.order && catalog.bears.length
    ? catalog.bears.map(({ id }) => ({ id: String(id) }))
    : [{ id: 'empty' }];

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  if (!catalog.order) return notFound();
  return (
    <OrderPage
      order={catalog.order}
      bears={catalog.bears}
      example={catalog.bears.find((bear) => String(bear.id) === id)}
      terms={catalog.information?.terms ?? catalog.workshop?.terms}
    />
  );
};

export default Page;
