import React from 'react';
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PublicBear } from '@atelier/public';
import { Album } from '../src/Album';

Object.assign(globalThis, { React });
const bear: PublicBear = {
  id: 1,
  slug: 'leva',
  name: 'Лёва',
  photos: [{ src: '/portrait.webp', alt: 'Лёва', width: 500, height: 600 }],
  birthMonth: 4,
  birthYear: 2024,
  heightCm: 25,
  materials: 'Плюш',
  shortStory: 'Любит чай.',
  availability: 'available',
  priceRub: 15000,
};

test('С одним портретом нет листания или повторной карточки', () => {
  const html = renderToStaticMarkup(<Album bears={[bear]} />);
  assert.equal(html.match(/<img /g)?.length, 1);
  assert.match(
    html,
    /href="\/bears\/leva\/" aria-label="Рассмотреть мишку Лёва"/,
  );
  assert.match(html, /25 см.*В наличии.*15\s000 ₽.*Любит чай/);
  assert.doesNotMatch(html, /<button/);
});

test('Без сценариев доступны все работы и приглашение на заказ', () => {
  const reserved: PublicBear = {
    ...bear,
    id: 2,
    slug: 'misha',
    name: 'Миша',
    availability: 'reserved',
  };
  const home: PublicBear = {
    ...bear,
    id: 3,
    slug: 'tim',
    name: 'Тим',
    availability: 'home',
    priceRub: undefined,
  };
  const html = renderToStaticMarkup(
    <Album bears={[reserved, home]} hasOrder />,
  );
  assert.match(html, /Сейчас свободных мишек нет/);
  assert.match(html, /href="\/order\/"/);
  assert.match(html, /href="\/bears\/misha\/".*Миша/);
  assert.match(html, /href="\/bears\/tim\/".*Тим/);
  assert.equal(html.match(/₽/g)?.length, 1);
  assert.match(
    renderToStaticMarkup(<Album bears={[home]} />),
    /Все мишки уже дома/,
  );
});
