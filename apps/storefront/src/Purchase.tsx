import { contact } from '@atelier/public';
import { Contact } from './Contact';
export const Purchase = ({
  name,
  path,
  terms = contact.terms,
}: {
  name: string;
  path: string;
  terms?: string;
}) => (
  <Contact
    label="Хочу забрать домой"
    message={`Здравствуйте, Анфиса! Мне понравился мишка «${name}». Подскажите, он ещё свободен?\n${new URL(path, process.env.STOREFRONT_URL || 'http://localhost:8080')}`}
    hint={
      'В Telegram откроется готовое сообщение с именем и ссылкой на мишку. Вам останется только нажать «Отправить».\n\n' +
      terms
    }
  />
);
