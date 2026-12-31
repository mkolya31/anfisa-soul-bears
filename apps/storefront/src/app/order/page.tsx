import { notFound } from 'next/navigation';
import { catalog } from '../../catalog';
import { OrderPage } from '../../OrderPage';

import { orderMetadata } from './metadata';

export const metadata = orderMetadata;

const Page = () =>
  catalog.order ? (
    <OrderPage
      order={catalog.order}
      bears={catalog.bears}
      terms={catalog.information?.terms ?? catalog.workshop?.terms}
    />
  ) : (
    notFound()
  );

export default Page;
