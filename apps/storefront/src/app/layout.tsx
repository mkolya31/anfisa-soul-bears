import '@fontsource/lora/cyrillic-400.css';
import '@fontsource/marck-script/cyrillic-400.css';
import '@fontsource/manrope/cyrillic-500.css';
import '@fontsource/manrope/latin-500.css';
import { catalog } from '../catalog';
import './atelier.css';

export const metadata = {
  metadataBase: new URL(process.env.STOREFRONT_URL || 'http://localhost:8080'),
  alternates: { canonical: '/' },
  title: 'Авторские мишки Тедди — Anfisa Soul Bears',
  description:
    'Мишки Тедди ручной работы из мастерской Анфисы. Доставка по России.',
};
const Layout = ({ children }: { children: React.ReactNode }) => (
  <html lang="ru">
    <body>
      <header>
        <a href="/">Anfisa Soul Bears</a>
        <nav>
          <a href="/#collection">Мишки</a>
          {catalog.about && <a href="/#about">Обо мне</a>}
          {catalog.order && <a href="/order/">Мишка на заказ</a>}
        </nav>
      </header>
      <main>{children}</main>
    </body>
  </html>
);
export default Layout;
