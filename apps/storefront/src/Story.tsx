import type { PublicBear, Snapshot } from '@atelier/public';
export const Story = ({
  bear,
  information,
}: {
  bear: PublicBear;
  information?: Snapshot['information'];
}) => {
  const info = information ?? {
    purpose: 'Мишка создан для коллекции и не подходит для активной игры.',
    kit: 'Паспорт мишки, мешочек для хранения и подарочная коробка.',
  };
  const rows = [
    ['Материалы', bear.materials],
    ['Наполнитель', bear.filling],
    ['Глазки', bear.eyes],
    ['Крепления', bear.joints],
    ['Аксессуары', bear.accessories],
  ];
  return (
    <section className="bear-story">
      <p>{bear.story?.trim() || bear.shortStory}</p>
      {bear.description?.trim() && <p>{bear.description}</p>}
      <p>{info.purpose}</p>
      {info.kit?.trim() && (
        <details>
          <summary>Комплектация</summary>
          <p>{info.kit}</p>
        </details>
      )}
      <details>
        <summary>Характеристики</summary>
        <dl>
          {rows.map(
            ([label, value]) =>
              value?.trim() && (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ),
          )}
        </dl>
      </details>
      {info.care?.trim() && (
        <details>
          <summary>Рекомендации по уходу</summary>
          <p>{info.care}</p>
        </details>
      )}
    </section>
  );
};
