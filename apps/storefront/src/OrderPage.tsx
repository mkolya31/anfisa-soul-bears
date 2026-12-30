import { type PublicOrder, contact } from '@atelier/public';
import { TelegramButton } from './TelegramButton';
import { Contact } from './Contact';

const message =
  'Здравствуйте, Анфиса! Хочу заказать у вас мишку Тедди. Давайте обсудим, каким он может быть?';
const label = 'Обсудить мишку в Telegram';

export const OrderPage = ({
  order,
  terms = contact.terms,
}: {
  order: PublicOrder;
  terms?: string;
}) => (
  <section className="order">
    <h1>{order.title}</h1>
    <article>
      <div className="portrait">
        <img {...order.portrait} alt={order.portrait.alt} />
      </div>
      <div className="note">
        <p>{order.greeting}</p>
        {order.priceRub && (
          <p className="price">от {order.priceRub.toLocaleString('ru-RU')} ₽</p>
        )}
        <p>
          {order.note?.trim() ||
            order.duration?.trim() ||
            (order.priceRub
              ? 'Срок изготовления обсудим лично.'
              : 'Стоимость и сроки изготовления мы обсудим лично, когда определимся с образом вашего мишки.')}
        </p>
        <TelegramButton message={message} label={label} />
      </div>
    </article>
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
    <h2>Оплата и доставка</h2>
    <p>{terms} Предоплату обсудим лично.</p>
    <h2>Расскажите мне о своём мишке</h2>
    <p>{order.invitation}</p>
    <p>
      Если хотите, расскажите, каким вы представляете мишку, и укажите желаемую
      дату.
    </p>
    <Contact
      message={message}
      label={label}
      hint="В Telegram откроется готовое сообщение. Вы можете изменить его перед отправкой."
    />
  </section>
);
