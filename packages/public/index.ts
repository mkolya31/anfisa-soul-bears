export type Photo = { src: string; alt: string; width: number; height: number };

export type PublicBear = {
  id: number;
  slug: string;
  name: string;
  photos: Photo[];
  birthMonth: number;
  birthYear: number;
  heightCm: number;
  materials: string;
  shortStory: string;
  story?: string;
  description?: string;
  filling?: string;
  eyes?: string;
  joints?: string;
  accessories?: string;
} & (
  | { availability: 'home'; priceRub?: never }
  | { availability: 'available' | 'reserved'; priceRub: number }
);

export type PublicOrder = {
  title: string;
  greeting: string;
  portrait: Photo;
  priceRub?: number;
  duration?: string;
  note?: string;
  steps: { title: string; text: string; photo?: Photo }[];
  invitation: string;
  examples?: number[];
};

export type Snapshot = {
  information?: {
    purpose: string;
    kit?: string;
    care?: string;
    terms?: string;
  };
  workshop?: { title: string; greeting: string; terms?: string };
  about?: { photo: Photo; paragraphs: string[] };
  bears: PublicBear[];
  redirects?: Record<string, string>;
  order?: PublicOrder;
};

export const availabilityLabels = {
  available: 'В наличии',
  reserved: 'Забронирован',
  home: 'Уже дома',
} satisfies Record<PublicBear['availability'], string>;

export const contact = {
  get username() {
    const username = (
      process.env.TELEGRAM_USERNAME || 'example_anfisa_test'
    ).replace(/^@/, '');
    if (!/^\w{5,32}$/.test(username))
      throw new Error('Проверьте TELEGRAM_USERNAME');
    return username;
  },
  get phone() {
    const phone = process.env.CONTACT_PHONE || '+12025550100';
    if (!/^\+[1-9]\d{7,14}$/.test(phone))
      throw new Error('Проверьте CONTACT_PHONE');
    return phone;
  },
  terms:
    'Я подтвержу, свободен ли мишка, и мы обсудим оплату и доставку по России.',
};

export const validBearSlug = (slug: unknown) =>
  typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

export const bearPath = (slug: string) => '/bears/' + slug + '/';
