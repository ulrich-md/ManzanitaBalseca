import logo from "./assets/logo.webp";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Band, Comprar, Footer, Historia, Presentaciones, Sabor } from "./components/Sections";
import { Tv } from "./components/Tv";
import { Diario } from "./components/Diario";

function Intro() {
  return (
    <div className="intro" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            width: 14 + ((i * 23) % 60),
            animationDelay: `${(i % 6) * 0.09}s`,
          }}
        />
      ))}
      <img src={logo} alt="" />
    </div>
  );
}

export default function App() {
  return (
    <>
      <a className="skip" href="#historia">
        Saltar al contenido
      </a>
      <Intro />
      <Header />
      <main>
        <Hero />
        <Band />
        <Historia />
        <Sabor />
        <Presentaciones />
        <Band green />
        <Tv />
        <Diario />
        <Comprar />
      </main>
      <Footer />
    </>
  );
}
