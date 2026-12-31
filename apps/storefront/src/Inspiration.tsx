import type { PublicOrder, PublicBear } from '@atelier/public';

export const Inspiration = ({
  order,
  bears,
}: {
  order: PublicOrder;
  bears: Pick<PublicBear, 'id' | 'name' | 'photos'>[];
}) => {
  const examples = (order.examples ?? []).flatMap((id) => {
    const bear = bears.find((item) => item.id === id);
    return bear ? [bear] : [];
  });
  return (
    examples.length > 0 && (
      <>
        <h2>Для вдохновения</h2>
        <p>Каждый мишка уникален. Вместе мы придумаем образ для вашего.</p>
        <div className="scraps">
          {examples.map((bear) => (
            <div key={bear.id} className="portrait">
              <img {...bear.photos[0]} alt={bear.photos[0].alt} />
              <h3>{bear.name}</h3>
            </div>
          ))}
        </div>
      </>
    )
  );
};
