'use client';

import { bearPath } from '@atelier/public';

import { useState } from 'react';
import { availabilityLabels, type PublicBear } from '@atelier/public';
import { BearCard } from './BearCard';

export const Album = ({
  bears,
  hasOrder,
}: {
  bears: PublicBear[];
  hasOrder?: boolean;
}) => {
  const [index, setIndex] = useState(0);
  function previous() {
    setIndex((index + bears.length - 1) % bears.length);
  }
  function next() {
    setIndex((index + 1) % bears.length);
  }
  const active = bears[index];
  const others = bears.filter((bear) => bear !== active);
  const reserved = bears.some((bear) => bear.availability === 'reserved');
  return (
    <section id="collection">
      {active && (
        <div className="desk">
          <BearCard
            bear={active}
            pager={
              others.length > 0 && (
                <div className="pager">
                  <button
                    type="button"
                    aria-label="Предыдущий мишка"
                    onClick={previous}
                  >
                    ←
                  </button>
                  <span aria-live="polite">
                    {index + 1} / {bears.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Следующий мишка"
                    onClick={next}
                  >
                    →
                  </button>
                </div>
              )
            }
          />
        </div>
      )}
      {others.length > 0 && (
        <div className="companions">
          <h2>Ещё мишки</h2>
          <div className="scraps">
            {others.map((bear) => (
              <a key={bear.id} href={bearPath(bear.slug)}>
                <img
                  {...bear.photos[0]}
                  alt={bear.photos[0].alt}
                  loading="lazy"
                />
                <h3>{bear.name}</h3>
                <span>
                  {bear.heightCm} см ·{' '}
                  <strong>{availabilityLabels[bear.availability]}</strong>
                </span>
                {bear.availability !== 'home' && (
                  <div>{bear.priceRub.toLocaleString('ru')} ₽</div>
                )}
              </a>
            ))}
          </div>
        </div>
      )}
      {active && !bears.some((bear) => bear.availability === 'available') && (
        <div className="invitation">
          <h2>
            {reserved ? 'Сейчас свободных мишек нет' : 'Все мишки уже дома'}
          </h2>
          <p>
            {reserved
              ? 'Вы можете познакомиться с моими работами или заказать своего особенного мишку'
              : 'Но я с радостью сошью нового мишку специально для вас'}
          </p>
          {hasOrder && (
            <a className="button" href="/order/">
              Мишка на заказ
            </a>
          )}
        </div>
      )}
    </section>
  );
};
