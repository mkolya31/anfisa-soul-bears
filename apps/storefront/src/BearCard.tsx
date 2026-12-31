import { availabilityLabels, type PublicBear } from '@atelier/public';

export const BearCard = ({
  bear,
  detail = false,
  pager,
  purchase,
}: {
  bear: PublicBear;
  detail?: boolean;
  pager?: React.ReactNode;
  purchase?: React.ReactNode;
}) => {
  const Heading = detail ? 'h1' : 'h2';
  const path = '/bears/' + bear.slug + '/';
  const portrait = (
    <img {...bear.photos[0]} alt={bear.photos[0].alt} loading="eager" />
  );
  const month = new Intl.DateTimeFormat('ru', { month: 'long' }).format(
    new Date(bear.birthYear, bear.birthMonth - 1),
  );
  return (
    <article>
      <div className="portrait">
        {detail ? portrait : <a href={path}>{portrait}</a>}
        {pager}
      </div>
      <div className="note">
        {!detail && <span>Мишки Тедди ручной работы</span>}
        <Heading>{bear.name}</Heading>
        <div className="facts">
          {bear.heightCm} см ·{' '}
          <strong>{availabilityLabels[bear.availability]}</strong>
        </div>
        {bear.availability !== 'home' && (
          <div className="price">{bear.priceRub.toLocaleString('ru')} ₽</div>
        )}
        {detail && bear.availability === 'reserved' && (
          <p>
            Этот мишка уже забронирован. Возможно, вам приглянется кто-то ещё из
            моей мастерской
          </p>
        )}
        {purchase}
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
