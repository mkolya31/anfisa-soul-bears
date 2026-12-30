import type { PublicBear } from '@atelier/public';
import Image from 'next/image';

const labels = {
  available: 'В наличии',
  reserved: 'Забронирован',
  home: 'Уже дома',
};
export const BearCard = ({
  bear,
  detail = false,
}: {
  bear: PublicBear;
  detail?: boolean;
}) => {
  const Heading = detail ? 'h1' : 'h2';
  const path = '/bears/' + bear.slug + '/';
  const portrait = (
    <Image {...bear.photos[0]} alt={bear.photos[0].alt} loading="eager" />
  );
  const month = new Intl.DateTimeFormat('ru', { month: 'long' }).format(
    new Date(bear.birthYear, bear.birthMonth - 1),
  );
  return (
    <article>
      <div className="portrait">
        {detail ? portrait : <a href={path}>{portrait}</a>}
      </div>
      <div className="note">
        <Heading>{bear.name}</Heading>
        <div className="facts">
          {bear.heightCm} см · <strong>{labels[bear.availability]}</strong>
        </div>
        {bear.availability !== 'home' && (
          <div className="price">{bear.priceRub.toLocaleString('ru')} ₽</div>
        )}
        <p>{bear.shortStory}</p>
        {detail && (
          <p className="details">
            {month} {bear.birthYear} · {bear.materials}
          </p>
        )}
        {detail ? (
          <a href="/#collection">← К коллекции</a>
        ) : (
          <a
            className="button"
            href={path}
            aria-label={'Рассмотреть мишку ' + bear.name}
          >
            Рассмотреть
          </a>
        )}
      </div>
    </article>
  );
};
