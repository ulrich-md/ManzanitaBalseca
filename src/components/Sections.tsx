import type { ReactNode } from "react";
import { motion } from "motion/react";
import b312 from "../assets/bottle-312-sm.webp";
import b600 from "../assets/bottle-600-sm.webp";
import pack from "../assets/twelvepack.webp";
import rotulo from "../assets/rotulo.webp";
import imagotipo from "../assets/imagotipo.webp";
import mesa from "../assets/mesa.webp";
import mesaSm from "../assets/mesa-sm.webp";
import concentrado from "../assets/cazuela-concentrado.webp";
import azucar from "../assets/cazuela-azucar.webp";
import caramelo from "../assets/cazuela-caramelo.webp";
import citrico from "../assets/cazuela-citrico.webp";
import vainilla from "../assets/cazuela-vainilla.webp";
import { useContent } from "../lib/content";
import { MERCADO_LIBRE, TELEFONOS } from "../lib/site";
import { PapelPicado } from "./PapelPicado";

/** Única entrada del sitio: aparece con calma, una sola vez. */
export function Aparece({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -20px 0px" }}
      transition={{ duration: 0.5, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}

const HITOS = [
  ["1929", "Productos Balseca abre sus puertas en Tehuacán, Puebla."],
  ["Años 60", "Manzanita se vuelve favorita del sureste mexicano."],
  ["Hoy", "Las familias la siguen pidiendo bien fría."],
];

export function Historia() {
  return (
    <section className="historia">
      <i id="historia" className="ancla" />
      <div className="escena">
        <div className="fija">
          <Aparece className="wrap saludo">
            <h2>Somos una familia de Tehuacán</h2>
            <p className="lead">
              Desde 1929 hacemos refresco de manzana con el agua mineral de nuestra tierra. La receta sigue siendo la misma, y en
              la mesa siempre cabe uno más.
            </p>
          </Aparece>
          <img
            className="mesa"
            src={mesa}
            srcSet={`${mesaSm} 1200w, ${mesa} 2304w`}
            sizes="(max-width: 700px) 230vw, 100vw"
            alt="Mesa familiar con mantel bordado de manzanas, botellas de Manzanita Balseca, vasos servidos, pan dulce, flores y una cazuela de manzanas"
            width={2304}
            height={976}
          />
        </div>
      </div>
      <ol className="wrap hitos">
        {HITOS.map(([k, t]) => (
          <li key={k}>
            <b>{k}</b>
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

const INGREDIENTES = [
  "Concentrado Balseca",
  "Azúcar de caña refinada",
  "Color caramelo",
  "Ácido cítrico",
  "Vainilla de Papantla",
];

// La lista se edita en /admin: cada nombre busca su cazuela.
const CAZUELAS: [RegExp, string][] = [
  [/az[uú]car/i, azucar],
  [/caramelo/i, caramelo],
  [/c[ií]tric|lim[oó]n/i, citrico],
  [/vainilla/i, vainilla],
];
const cazuela = (n: string) => CAZUELAS.find(([r]) => r.test(n))?.[1] ?? concentrado;

export function Sabor() {
  const db = useContent("ingredientes").items;
  const servir = useContent("servir").items[0];
  const maridaje = useContent("maridaje").items;
  const lista = db.length ? db.map((i) => i.title) : INGREDIENTES;
  const datos = [
    ["Sírvela", servir ? servir.body || servir.title : "Bien fría, mejor con hielo"],
    ["Va bien con", maridaje.length ? maridaje.slice(0, 3).map((m) => m.title).join(", ") : "Tacos, mole y sobremesa"],
    ["Viene de", "Tehuacán, Puebla"],
  ];
  return (
    <section id="sabor" className="sabor">
      <Aparece className="wrap saludo">
        <h2>Esto lleva tu Manzanita</h2>
        <p className="lead">Dulce sin empalagar y con un final limpio a manzana.</p>
      </Aparece>
      <ul className="wrap ingredientes">
        {lista.map((n, i) => (
          <li key={n}>
            <Aparece delay={(i % 5) * 0.08}>
              <img src={cazuela(n)} alt="" loading="lazy" width={760} height={520} />
              <h3>{n}</h3>
            </Aparece>
          </li>
        ))}
      </ul>
      <dl className="wrap datos">
        {datos.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const PRODUCTOS = [
  { cls: "p312", img: b312, name: "La chica", spec: "312 ml, para llevar", alt: "Botella de 312 ml" },
  { cls: "p600", img: b600, name: "La de siempre", spec: "600 ml, para la comida", alt: "Botella de 600 ml" },
  { cls: "ppack", img: pack, name: "La caja", spec: "12 botellas de 600 ml, para la fiesta", alt: "Caja con 12 botellas de 600 ml" },
];

export function Presentaciones() {
  return (
    <section id="presentaciones" className="presentaciones">
      <Aparece className="wrap saludo">
        <h2>¿Cuál llevas a tu mesa?</h2>
        <p className="lead">El mismo sabor, en tres tamaños.</p>
      </Aparece>
      <div className="estante">
        <ul className="wrap">
          {PRODUCTOS.map((p) => (
            <li key={p.cls} className={p.cls}>
              <div className="pieza">
                <img src={p.img} alt={p.alt} loading="lazy" />
              </div>
              <h3>{p.name}</h3>
              <p>{p.spec}</p>
            </li>
          ))}
        </ul>
      </div>
      <p className="wrap accion">
        <a className="boton" href={MERCADO_LIBRE} target="_blank" rel="noopener noreferrer">
          Pedir la caja en MercadoLibre
        </a>
      </p>
    </section>
  );
}

export function Comprar() {
  return (
    <section id="comprar" className="comprar">
      <PapelPicado />
      <div className="wrap">
        <Aparece>
          <h2>Pídela como te quede más fácil</h2>
          <p className="lead">También la encuentras en abarrotes y refresquerías del sureste.</p>
          <div className="formas">
            <div>
              <h3>Por teléfono</h3>
              <p>Llámanos y te atendemos.</p>
              {TELEFONOS.map(([n, tel]) => (
                <a key={tel} className="tel" href={`tel:${tel}`}>
                  {n}
                </a>
              ))}
            </div>
            <div>
              <h3>Hasta tu casa</h3>
              <p>La caja de 12 botellas de 600 ml, con envío.</p>
              <a className="boton" href={MERCADO_LIBRE} target="_blank" rel="noopener noreferrer">
                Comprar en MercadoLibre
              </a>
            </div>
          </div>
        </Aparece>
        <figure className="rotulo">
          <img
            src={rotulo}
            alt="Rótulo de Manzanita Balseca: el orgullo D Tehuacán, Puebla, pa'todo México"
            loading="lazy"
            width={1400}
            height={1076}
          />
        </figure>
      </div>
    </section>
  );
}

const REDES = [
  ["Instagram", "https://www.instagram.com/marcobalseca1/"],
  ["TikTok", "https://www.tiktok.com/@marcobalseca1"],
  ["Facebook", "https://www.facebook.com/marcobalseca1"],
];

export function Footer() {
  return (
    <footer>
      <i className="cinta" aria-hidden="true" />
      <div className="wrap">
        <img src={imagotipo} alt="Manzanita Balseca" loading="lazy" />
        <div>
          <h2>Llámanos</h2>
          {TELEFONOS.map(([n, tel]) => (
            <a key={tel} href={`tel:${tel}`}>
              {n}
            </a>
          ))}
          <span>Tehuacán, Puebla</span>
        </div>
        <div>
          <h2>Síguenos</h2>
          {REDES.map(([n, h]) => (
            <a key={n} href={h} target="_blank" rel="noopener noreferrer">
              {n}
            </a>
          ))}
        </div>
      </div>
      <p className="legal" suppressHydrationWarning>
        © {new Date().getFullYear()} Productos Balseca S.A. Hecho en México con orgullo.
      </p>
    </footer>
  );
}
