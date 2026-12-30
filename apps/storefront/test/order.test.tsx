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
