import { CompraFija, Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Comprar, Footer, Historia, Presentaciones, Sabor } from "./components/Sections";
import { Agua } from "./components/Agua";
import { Tv } from "./components/Tv";
import { Diario } from "./components/Diario";

export default function App() {
  return (
    <>
      <a className="skip" href="#historia">
        Saltar al contenido
      </a>
      <Header />
      <main>
        <Hero />
        <Agua />
        <Historia />
        <Sabor />
        <Presentaciones />
        <Diario />
        <Tv />
        <Comprar />
      </main>
      <Footer />
      <CompraFija />
    </>
  );
}
