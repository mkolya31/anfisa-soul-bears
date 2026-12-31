import { catalog } from '../catalog';
import { Album } from '../Album';
import { contact } from '@atelier/public';

const { workshop, about, bears, order } = catalog;

const Home = () => (
  <div className="home">
    <div className="welcome">
      <h1>{workshop?.title ?? 'Мишки из моей мастерской'}</h1>
      {workshop && <p>{workshop.greeting}</p>}
    </div>
    <Album bears={bears} hasOrder={Boolean(order)} />
    <p className="terms">
      {catalog.information?.terms ?? workshop?.terms ?? contact.terms}
    </p>
    {about && (
      <section id="about">
        <article>
          <div className="portrait">
            <img {...about.photo} alt={about.photo.alt} />
          </div>
          <div>
            <h2>Обо мне</h2>
            {about.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
            <a href="#collection">← К коллекции</a>
          </div>
        </article>
      </section>
    )}
  </div>
);
export default Home;
