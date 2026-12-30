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
    alternates: { canonical: '/bears/' + bear.slug + '/' },
    title: bear.name + ' · ' + bear.heightCm + ' см — Anfisa Soul Bears',
    description: bear.materials + '. ' + bear.shortStory,
  };
};
import { Purchase } from '../../../Purchase';
const BearPage = async (props: Props) => {
  const bear = await findBear(props);
  return (
    <BearCard
      bear={bear}
      detail
      purchase={
        bear.availability === 'available' && (
          <Purchase
            terms={catalog.workshop?.terms}
            name={bear.name}
            path={'/bears/' + bear.slug + '/'}
          />
        )
      }
    />
  );
};
export default BearPage;
