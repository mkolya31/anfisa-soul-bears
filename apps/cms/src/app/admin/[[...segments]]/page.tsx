import config from '@payload-config';
import { RootPage, generatePageMetadata } from '@payloadcms/next/views';
import { importMap } from '../importMap.js';

type Props = {
  params: Promise<{ segments: string[] }>;
  searchParams: Promise<Record<string, string | string[]>>;
};

export const generateMetadata = (props: Props) =>
  generatePageMetadata({ ...props, config });
const Page = (props: Props) => RootPage({ ...props, config, importMap });
export default Page;
