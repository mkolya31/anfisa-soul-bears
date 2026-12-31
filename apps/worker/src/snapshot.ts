import type { Bear, Media } from '@atelier/cms/types';
import type { Photo, PublicBear, Snapshot } from '@atelier/public';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { Payload } from 'payload';
import sharp from 'sharp';

type PhotoPaths = { originals: string; output: string };

const renderPhoto = async (
  media: Media | number,
  name: string,
  { originals, output }: PhotoPaths,
): Promise<Photo> => {
  if (
    typeof media === 'number' ||
    !media.filename ||
    basename(media.filename) !== media.filename
  )
    throw new Error('Нет оригинала фото для мишки ' + name);
  const { data, info } = await sharp(join(originals, media.filename))
    .rotate()
    .resize({
      width: 1800,
      height: 1800,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 87 })
    .toBuffer({ resolveWithObject: true });
  const file = createHash('sha256').update(data).digest('hex') + '.webp';
  await writeFile(join(output, file), data);
  return {
    src: '/photos/' + file,
    alt: media.alt?.trim() || 'Мишка Тедди ' + name,
    width: info.width,
    height: info.height,
  };
};

const text = (value?: string | null) => value?.trim() || undefined;

const publicBear = async (
  bear: Bear,
  paths: PhotoPaths,
): Promise<PublicBear> => {
  const {
    id,
    name,
    birthYear,
    heightCm,
    materials,
    shortStory,
    availability,
    priceRub,
  } = bear;
  const photos: Photo[] = [];
  for (const photo of bear.photos)
    photos.push(await renderPhoto(photo, name, paths));
  if (!photos.length) throw new Error('Нет портрета для мишки ' + name);
  const card = {
    id,
    slug: bear.slug || String(id),
    name,
    birthYear,
    birthMonth: Number(bear.birthMonth),
    heightCm,
    materials,
    shortStory,
    photos,
    story: text(bear.story),
    description: text(bear.description),
    filling: text(bear.filling),
    eyes: text(bear.eyes),
    joints: text(bear.joints),
    accessories: text(bear.accessories),
  };
  if (availability === 'home') return { ...card, availability };
  if (!priceRub) throw new Error('Не указана цена для мишки ' + name);
  return { ...card, availability, priceRub };
};

const compareBears = (a: Bear, b: Bear) => {
  const rank = { available: 0, reserved: 1, home: 2 };
  return (
    rank[a.availability] - rank[b.availability] ||
    Date.parse(b.firstPublishedAt ?? b.createdAt) -
      Date.parse(a.firstPublishedAt ?? a.createdAt) ||
    b.id - a.id
  );
};

const addWorkshop = async (
  payload: Payload,
  album: Snapshot,
  { originals, output }: PhotoPaths,
) => {
  const home = await payload.findGlobal({ slug: 'home', draft: false });
  if (home._status === 'published')
    album.workshop = {
      title: home.title,
      greeting: home.greeting,
      terms: text(home.terms),
    };
  const info = await payload.findGlobal({ slug: 'information', draft: false });
  if (info._status === 'published')
    album.information = {
      purpose: info.purpose,
      kit: text(info.kit),
      care: text(info.care),
      terms: text(info.terms),
    };
  const about = await payload.findGlobal({
    slug: 'about',
    draft: false,
    depth: 1,
  });
  if (about._status === 'published')
    album.about = {
      photo: await renderPhoto(about.photo, 'мастерской', {
        originals,
        output,
      }),
      paragraphs: about.paragraphs.map(({ text }) => text),
    };
};
export const snapshot = async (
  payload: Payload,
  publicDir: string,
): Promise<Snapshot> => {
  const output = join(publicDir, 'photos');
  await mkdir(output, { recursive: true });
  const originals = payload.collections.media.config.upload.staticDir;
  if (!originals) throw new Error('Не задан путь к оригиналам');
  const { docs } = await payload.find({
    collection: 'bears',
    draft: false,
    depth: 1,
    pagination: false,
    where: { _status: { equals: 'published' } },
  });
  docs.sort(compareBears);
  const bears: PublicBear[] = [];
  const redirects: Record<string, string> = {};
  for (const bear of docs) {
    const card = await publicBear(bear, { originals, output });
    bears.push(card);
    for (const previous of bear.previousSlugs ?? [])
      redirects[previous.slug] = card.slug;
  }
  const order = await publicOrder(payload, { originals, output }, bears);
  const album: Snapshot = { bears, redirects, order };
  await addWorkshop(payload, album, { originals, output });
  return album;
};

const publicOrder = async (
  payload: Payload,
  paths: PhotoPaths,
  bears: PublicBear[],
) => {
  const order = await payload.findGlobal({
    slug: 'order',
    draft: false,
    depth: 1,
  });
  if (order._status !== 'published') return;
  const photo = (media: Media | number) =>
    renderPhoto(media, 'на заказ', paths);
  const steps = await Promise.all(
    order.steps.map(async (step) => ({
      title: step.title,
      text: step.text,
      photo: step.photo ? await photo(step.photo) : undefined,
    })),
  );
  return {
    title: order.title,
    greeting: order.greeting,
    portrait: await photo(order.portrait),
    priceRub: order.priceRub ?? undefined,
    duration: text(order.duration),
    note: text(order.note),
    steps,
    invitation: order.invitation,
    examples: (order.examples ?? [])
      .map((bear) => (typeof bear === 'number' ? bear : bear.id))
      .filter((id) => bears.some((bear) => bear.id === id)),
  };
};
