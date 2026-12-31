import React from 'react';
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PublicBear } from '@atelier/public';
import { BearCard } from '../src/BearCard';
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

test('На странице видны все снимки, история и общие сведения даже у проданного мишки', () => {
  const information = {
    purpose: 'Для коллекции',
    kit: 'Паспорт',
    care: 'Без воды',
  };
  const html = renderToStaticMarkup(
    <BearCard
      detail
      information={information}
      bear={{
        ...bear,
        availability: 'home',
        priceRub: undefined,
        photos: [
          ...bear.photos,
          { ...bear.photos[0], src: '/side.webp', alt: 'Спинка' },
        ],
        story: 'Полная история',
        description: 'Мягкий',
        filling: 'Опилки',
        joints: 'Шплинты',
        eyes: 'Стекло',
        accessories: 'Шарф',
      }}
    />,
  );
  assert.match(
    html,
    /alt="Спинка".*<h1>Лёва.*апрель 2024.*Уже дома.*Полная история.*Мягкий.*Для коллекции.*Комплектация.*Паспорт.*Характеристики.*Плюш.*Опилки.*Стекло.*Шплинты.*Шарф.*Рекомендации по уходу.*Без воды/,
  );
  assert.doesNotMatch(html, /₽|Любит чай/);
  const minimal = renderToStaticMarkup(
    <BearCard detail bear={bear} information={information} />,
  );
  assert.match(minimal, /Любит чай.*Для коллекции.*Паспорт.*Плюш.*Без воды/);
  assert.doesNotMatch(minimal, /Миниатюра|Наполнитель|Аксессуары/);
});

test('Обсудить похожего мишку можно по стабильной ссылке из обоих недоступных состояний', () => {
  for (const availability of ['reserved', 'home'] as const) {
    const example: PublicBear =
      availability === 'home'
        ? { ...bear, availability, priceRub: undefined }
        : { ...bear, availability };
    const html = renderToStaticMarkup(
      <BearCard bear={example} detail hasOrder />,
    );
    assert.match(html, /href="\/order\/1\/">Хочу похожего мишку/);
    assert.match(html, /К коллекции/);
    assert.doesNotMatch(html, /Хочу забрать домой/);
    assert.doesNotMatch(
      renderToStaticMarkup(<Album bears={[example, bear]} hasOrder />),
      /свободных мишек нет|Все мишки уже дома/,
    );
  }
  assert.doesNotMatch(
    renderToStaticMarkup(<BearCard bear={bear} detail hasOrder />),
    /Хочу похожего мишку/,
  );
});
