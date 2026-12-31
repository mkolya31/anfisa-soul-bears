import { bearPath } from '@atelier/public';
import { Story } from './Story';
import { Gallery } from './Gallery';
import {
  availabilityLabels,
  type PublicBear,
  type Snapshot,
} from '@atelier/public';

export const BearCard = ({
  bear,
  detail = false,
  pager,
  purchase,
  information,
  hasOrder,
}: {
  bear: PublicBear;
  detail?: boolean;
  pager?: React.ReactNode;
  purchase?: React.ReactNode;
  information?: Snapshot['information'];
  hasOrder?: boolean;
}) => {
  const path = bearPath(bear.slug);
  const portrait = (
    <img {...bear.photos[0]} alt={bear.photos[0].alt} loading="eager" />
  );
  const month = new Intl.DateTimeFormat('ru', { month: 'long' }).format(
    new Date(bear.birthYear, bear.birthMonth - 1),
  );
  const price = bear.availability !== 'home' && (
    <div className="price">{bear.priceRub.toLocaleString('ru')} ₽</div>
  );
  if (!detail)
    return (
      <article>
        <div className="portrait">
          <a href={path}>{portrait}</a>
          {pager}
        </div>
        <div className="note">
          <span>Мишки Тедди ручной работы</span>
          <h2>{bear.name}</h2>
          <div className="facts">
            {bear.heightCm} см ·{' '}
            <strong>{availabilityLabels[bear.availability]}</strong>
          </div>
          {price}
          <p>{bear.shortStory}</p>
          <a
            className="button"
            href={path}
            aria-label={'Рассмотреть мишку ' + bear.name}
          >
            Рассмотреть
          </a>
        </div>
      </article>
    );
  return (
    <>
      <article className="bear-detail">
        <Gallery photos={bear.photos} />
        <div className="note">
          <h1>{bear.name}</h1>
          <div className="facts">
            <span>
              {month} {bear.birthYear}
            </span>
            <span>{bear.heightCm} см</span>
            <strong>{availabilityLabels[bear.availability]}</strong>
          </div>
          {price}
          {bear.availability === 'reserved' && (
            <p>
              Этот мишка уже забронирован. Возможно, вам приглянется кто-то ещё
              из моей мастерской
            </p>
          )}
          {purchase}
          {bear.availability !== 'available' && hasOrder && (
            <p>
              <a className="button" href={'/order/' + bear.id + '/'}>
                Хочу похожего мишку
              </a>
            </p>
          )}
          <a href="/#collection">← К коллекции</a>
        </div>
      </article>
      <Story bear={bear} information={information} />
    </>
  );
};
