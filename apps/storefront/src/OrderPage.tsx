import { bearPath } from '@atelier/public';
import { Inspiration } from './Inspiration';
import { type PublicOrder, type PublicBear, contact } from '@atelier/public';
import { TelegramButton } from './TelegramButton';
import { Contact } from './Contact';

const genericMessage =
  'Здравствуйте, Анфиса! Хочу заказать у вас мишку Тедди. Давайте обсудим, каким он может быть?';
const estimate = (order: PublicOrder) =>
  order.note?.trim() ||
  order.duration?.trim() ||
  (order.priceRub
    ? 'Срок изготовления обсудим лично.'
    : 'Стоимость и сроки изготовления мы обсудим лично, когда определимся с образом вашего мишки.');

const label = 'Обсудить мишку в Telegram';

export const OrderPage = ({
  order,
  example,
  bears = [],
  terms = contact.terms,
}: {
  order: PublicOrder;
  bears?: Pick<PublicBear, 'id' | 'name' | 'photos'>[];
  example?: Pick<PublicBear, 'name' | 'slug' | 'photos'>;
  terms?: string;
}) => {
  const message = example
    ? `Здравствуйте, Анфиса! Мне очень понравился мишка ${example.name}. Хотелось бы заказать у вас мишку в похожем стиле. Давайте обсудим?\n${new URL(bearPath(example.slug), process.env.STOREFRONT_URL || 'http://localhost:8080')}`
    : genericMessage;
  return (
    <section className="order">
      <h1>{order.title}</h1>
      <article>
        <div className="portrait">
          <img {...order.portrait} alt={order.portrait.alt} />
        </div>
        <div className="note">
          <p>{order.greeting}</p>
          {order.priceRub && (
            <p className="price">
              от {order.priceRub.toLocaleString('ru-RU')} ₽
            </p>
          )}
          <p>{estimate(order)}</p>
          <TelegramButton message={message} label={label} />
        </div>
      </article>
      {example && (
        <article>
          <div className="portrait">
            <img {...example.photos[0]} alt={example.photos[0].alt} />
          </div>
          <div className="note">
            <h2>{example.name}</h2>
            <p>
              Давайте обсудим, что вам понравилось в этом мишке. У каждого моего
              мишки свой уникальный характер.
            </p>
          </div>
        </article>
      )}
      <h2>Как рождается ваш мишка</h2>
      {order.steps.map((step, index) => (
        <article key={index} className="step">
          {step.photo && (
            <div className="portrait">
              <img {...step.photo} alt={step.photo.alt} />
            </div>
          )}
          <div className="note">
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
        </article>
      ))}
      <Inspiration order={order} bears={bears} />
      <h2>Оплата и доставка</h2>
      <p>{terms} Предоплату обсудим лично.</p>
      <h2>Расскажите мне о своём мишке</h2>
      <p>{order.invitation}</p>
      <p>
        Если хотите, расскажите, каким вы представляете мишку, и укажите
        желаемую дату.
      </p>
      <Contact
        message={message}
        label={label}
        hint="В Telegram откроется готовое сообщение. Вы можете изменить его перед отправкой."
      />
    </section>
  );
};
