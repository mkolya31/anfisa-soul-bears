import { CopyMessage } from './CopyMessage';
import { contact } from '@atelier/public';

import { TelegramButton } from './TelegramButton';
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
    <TelegramButton message={message} label={label} />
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
