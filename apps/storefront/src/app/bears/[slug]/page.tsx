import { bearPath } from '@atelier/public';
import { availabilityLabels } from '@atelier/public';
import { catalog } from '../../../catalog';
import { BearCard } from '../../../BearCard';
import { notFound } from 'next/navigation';

export const generateStaticParams = () =>
  catalog.bears.length
    ? catalog.bears.map(({ slug }) => ({ slug }))
    : [{ slug: 'empty' }];
type Props = { params: Promise<{ slug: string }> };
const findBear = async ({ params }: Props) => {
  const { slug } = await params;
  return catalog.bears.find((bear) => bear.slug === slug) ?? notFound();
};
export const generateMetadata = async (props: Props) => {
  const bear = await findBear(props);
  return {
    alternates: { canonical: bearPath(bear.slug) },
    title: bear.name + ' · ' + bear.heightCm + ' см — Anfisa Soul Bears',
    description:
      availabilityLabels[bear.availability] +
      '. ' +
      bear.materials +
      '. ' +
      bear.shortStory,
  };
};
import { Purchase } from '../../../Purchase';
const BearPage = async (props: Props) => {
  const bear = await findBear(props);
  return (
    <BearCard
      bear={bear}
      detail
      information={catalog.information}
      hasOrder={Boolean(catalog.order)}
      purchase={
        bear.availability === 'available' && (
          <Purchase
            terms={catalog.information?.terms ?? catalog.workshop?.terms}
            name={bear.name}
            path={bearPath(bear.slug)}
          />
        )
      }
    />
  );
};
export default BearPage;
