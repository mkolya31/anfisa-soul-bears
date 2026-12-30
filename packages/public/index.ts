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
} & (
  | { availability: 'home'; priceRub?: never }
  | { availability: 'available' | 'reserved'; priceRub: number }
);

export type Snapshot = { bears: PublicBear[] };
