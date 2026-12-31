import React from 'react';
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { OrderPage } from '../src/OrderPage';

Object.assign(globalThis, { React });
const order = {
  title: 'Мишка на заказ',
  greeting: 'Я сошью уникального мишку',
  portrait: {
    src: '/photos/portrait.webp',
    alt: 'Портрет',
    width: 300,
    height: 400,
  },
  steps: Array.from({ length: 5 }, (_, i) => ({
    title: 'Шаг ' + i,
    text: 'Записка ' + i,
  })),
  invitation: 'Напишите мне',
};
test('Пять записок и два одинаковых черновика без ссылки на мишку доступны в HTML', () => {
  const html = renderToStaticMarkup(<OrderPage order={order} />);
  const draft =
    'Здравствуйте, Анфиса! Хочу заказать у вас мишку Тедди. Давайте обсудим, каким он может быть?';
  const links = [...html.matchAll(/href="(https:\/\/t\.me\/[^"]+)"/g)];
  assert.deepEqual(
    links.map((link) => new URL(link[1]).searchParams.get('text')),
    [draft, draft],
  );
  assert.match(html, /href="tel:/);
  assert.match(html, /href="sms:/);
  assert.match(html, /Скопировать сообщение/);
  assert.ok(html.includes(draft));
  assert.equal(html.match(/<img /g)?.length, 1);
  let index = 0;
  for (const text of [
    order.greeting,
    'Обсудить мишку в Telegram',
    ...order.steps.map((s) => s.text),
    'Оплата и доставка',
    order.invitation,
    'Обсудить мишку в Telegram',
  ]) {
    const next = html.indexOf(text, index);
    assert.ok(next > index, text);
    index = next + text.length;
  }
});

test('Записка заменяет только срок у первой кнопки, после очистки возвращается срок', () => {
  for (const priceRub of [undefined, 15000]) {
    for (const duration of [undefined, 'Три недели']) {
      for (const note of ['До осени занята', '', undefined]) {
        const html = renderToStaticMarkup(
          <OrderPage order={{ ...order, priceRub, duration, note }} />,
        );
        const [first, rest] = html.split('Обсудить мишку в Telegram');
        assert.equal(first.includes('от 15 000 ₽'), !!priceRub);
        assert.equal(first.includes('Три недели'), !!duration && !note);
        assert.equal(first.includes('До осени занята'), !!note);
        assert.doesNotMatch(rest, /Три недели|До осени занята/);
        assert.equal(
          first.includes(
            'Стоимость и сроки изготовления мы обсудим лично, когда определимся с образом вашего мишки',
          ),
          !note && !duration && !priceRub,
        );
      }
    }
  }
});

test('По прежней ссылке на заказ видны текущие портрет, имя и адрес в обоих черновиках, SMS и копии', () => {
  const bear = {
    id: 7,
    name: 'Тёма',
    slug: 'new-name',
    photos: [{ ...order.portrait, src: '/tema.webp' }],
  };
  const html = renderToStaticMarkup(<OrderPage order={order} example={bear} />);
  const draft =
    'Здравствуйте, Анфиса! Мне очень понравился мишка Тёма. Хотелось бы заказать у вас мишку в похожем стиле. Давайте обсудим?\nhttp://localhost:8080/bears/new-name/';
  const links = [
    ...html.matchAll(/href="(https:\/\/t\.me\/[^"]+|sms:[^"]+)"/g),
  ];
  assert.deepEqual(
    links.map(([, href]) => {
      const params = new URL(href).searchParams;
      return params.get('text') ?? params.get('body');
    }),
    [draft, draft, draft],
  );
  assert.match(html, /src="\/tema.webp".*Тёма.*уникал/i);
  assert.ok(html.includes(draft));
});

test('Подборка с портретами в порядке выбора Анфисы расположена между шагами и оплатой', () => {
  const bears = [
    { id: 7, name: 'Тёма', photos: [{ ...order.portrait, src: '/tema.webp' }] },
    { id: 8, name: 'Лёва', photos: [{ ...order.portrait, src: '/leva.webp' }] },
  ];
  const html = renderToStaticMarkup(
    <OrderPage order={{ ...order, examples: [8, 7] }} bears={bears} />,
  );
  assert.match(
    html,
    /Записка 4.*Для вдохновения.*уникал.*src="\/leva.webp".*Лёва.*src="\/tema.webp".*Тёма.*Оплата и доставка/i,
  );
  const empty = renderToStaticMarkup(
    <OrderPage order={{ ...order, examples: [] }} bears={bears} />,
  );
  assert.doesNotMatch(empty, /Для вдохновения/);
});
