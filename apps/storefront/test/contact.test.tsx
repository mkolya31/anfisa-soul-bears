import React from 'react';
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Purchase } from '../src/Purchase';

Object.assign(globalThis, { React });
process.env.STOREFRONT_URL = 'https://atelier.example/';
process.env.TELEGRAM_USERNAME = '@example_anfisa_test';

test('Личный чат открывается с именем и актуальным адресом выбранного мишки', () => {
  for (const [name, slug] of [
    ['Лёва', 'leva'],
    ['Тёма & Ко', 'tema-2'],
  ]) {
    const html = renderToStaticMarkup(
      <Purchase name={name} path={`/bears/${slug}/`} />,
    );
    const href = html.match(/href="(https:\/\/t\.me\/[^"]+)"/)?.[1];
    assert.ok(href);
    const link = new URL(href);
    assert.equal(link.pathname, '/example_anfisa_test');
    assert.equal(
      link.searchParams.get('text'),
      `Здравствуйте, Анфиса! Мне понравился мишка «${name}». Подскажите, он ещё свободен?\nhttps://atelier.example/bears/${slug}/`,
    );
    assert.match(html, /Хочу забрать домой/);
  }
});

test('Номер для набора и SMS совпадает, текст SMS совпадает с черновиком Telegram', () => {
  process.env.CONTACT_PHONE = '+12025550101';
  const html = renderToStaticMarkup(
    <Purchase name="Тёма" path="/bears/tema/" />,
  );
  assert.match(html, /href="tel:\+12025550101">\+12025550101/);
  const body = html.match(/href="sms:\+12025550101\?body=([^"]+)"/)?.[1];
  assert.ok(body);
  assert.equal(
    decodeURIComponent(body),
    'Здравствуйте, Анфиса! Мне понравился мишка «Тёма». Подскажите, он ещё свободен?\nhttps://atelier.example/bears/tema/',
  );
  assert.match(html, /Написать SMS/);
  assert.match(
    html,
    /Я подтвержу, свободен ли мишка, и мы обсудим оплату и доставку по России\./,
  );
});

test('Черновик доступен для ручного копирования без JavaScript', () => {
  const html = renderToStaticMarkup(
    <Purchase name="Лёва" path="/bears/leva/" />,
  );
  assert.match(html, /Скопировать сообщение/);
  assert.match(
    html,
    /Здравствуйте, Анфиса! Мне понравился мишка «Лёва». Подскажите, он ещё свободен\?\nhttps:\/\/atelier.example\/bears\/leva\//,
  );
});
