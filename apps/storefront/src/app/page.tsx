import { catalog } from '../catalog';
import { BearCard } from '../BearCard';

const Home = () => (
  <section id="collection">
    <h1>Мишки из моей мастерской</h1>
    {catalog.bears.map((bear) => (
      <BearCard key={bear.id} bear={bear} />
    ))}
  </section>
);
export default Home;
