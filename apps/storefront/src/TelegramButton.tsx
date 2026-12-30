import { contact } from '@atelier/public';
export const TelegramButton = ({
  label,
  message,
}: {
  label: string;
  message: string;
}) => (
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
);
