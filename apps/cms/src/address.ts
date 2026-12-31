import type { PayloadRequest } from 'payload';
const letters = [
  'a',
  'b',
  'v',
  'g',
  'd',
  'e',
  'yo',
  'zh',
  'z',
  'i',
  'y',
  'k',
  'l',
  'm',
  'n',
  'o',
  'p',
  'r',
  's',
  't',
  'u',
  'f',
  'kh',
  'ts',
  'ch',
  'sh',
  'shch',
  '',
  'y',
  '',
  'e',
  'yu',
  'ya',
];
export const suggest = (name: string) =>
  name
    .toLowerCase()
    .replace(
      /[а-яё]/g,
      (letter) => letters['абвгдеёжзийклмнопрстуфхцчшщъыьэюя'.indexOf(letter)],
    )
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'bear';

export const availableAddress = async (
  req: PayloadRequest,
  slug: string,
  owner?: number,
) => {
  const taken = new Set<string>();
  for (const draft of [false, true]) {
    const { docs } = await req.payload.find({
      collection: 'bears',
      req,
      draft,
      pagination: false,
      depth: 0,
      select: { slug: true, previousSlugs: true },
    });
    for (const bear of docs) {
      if (bear.id === owner) continue;
      taken.add(bear.slug || String(bear.id));
      for (const previous of bear.previousSlugs ?? []) taken.add(previous.slug);
    }
  }
  if (!taken.has(slug)) return slug;
  let suffix = 2;
  while (taken.has(slug + '-' + suffix)) suffix++;
  return slug + '-' + suffix;
};
