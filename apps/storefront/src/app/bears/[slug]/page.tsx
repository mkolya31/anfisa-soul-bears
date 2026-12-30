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
const BearPage = async (props: Props) => (
  <BearCard bear={await findBear(props)} detail />
);
export default BearPage;
