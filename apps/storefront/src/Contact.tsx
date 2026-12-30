import { CopyMessage } from './CopyMessage';
import { contact } from '@atelier/public';

export const Contact = ({
  message,
  label,
  hint,
}: {
  message: string;
  label: string;
  hint: string;
}) => (
  <div className="contact">
    <a
      className="button"
      href={
        'https://t.me/' +
        contact.username +
        '?text=' +
        encodeURIComponent(message)
      }
    >
      {label}
    </a>
    <p>{hint}</p>
    <CopyMessage message={message} />
    <p>
      Нет Telegram? Позвоните мне по номеру{' '}
      <a href={'tel:' + contact.phone}>{contact.phone}</a> или{' '}
      <a href={'sms:' + contact.phone + '?body=' + encodeURIComponent(message)}>
        Написать SMS
      </a>
    </p>
  </div>
);
