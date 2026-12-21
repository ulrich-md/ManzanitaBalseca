import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import b312 from "../assets/bottle-312.webp";
import b600 from "../assets/bottle-600.webp";
import pack from "../assets/twelvepack.webp";
import rotulo from "../assets/rotulo.webp";
import ingredientes from "../assets/ingredientes.webp";
import imagotipo from "../assets/imagotipo.webp";
import shirtY from "../assets/shirt-yellow.webp";
import shirtW from "../assets/shirt-white.webp";
import shirtG from "../assets/shirt-green.webp";
import chapa from "../assets/st-chapa-grande.webp";
import lataMx from "../assets/st-lata-mexico.webp";
import diamond from "../assets/st-botella-diamond.webp";
import acostada from "../assets/st-botella-acostada.webp";
import { useContent } from "../lib/content";
import { MERCADO_LIBRE } from "../lib/site";
import { useReduced } from "../lib/useReduced";

export function Band({ green = false }: { green?: boolean }) {
  const words = ["Refrescante", "Tradición mexicana", "Desde 1929", "Sabor manzana", "Tehuacán, Puebla"];
  return (
    <div className={`marquee${green ? " green" : ""}`} aria-hidden="true">
      <div>
        {[...words, ...words, ...words, ...words].map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
    </div>
  );
}

const HITOS = [
  ["1929", "Productos Balseca S.A. abre en Tehuacán, Puebla."],
  ["Años 60", "Manzanita se vuelve favorita del sureste mexicano."],
  ["Hoy", "Familias enteras la siguen pidiendo bien fría."],
];

export function Historia() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);
  const rotate = useTransform(scrollYProgress, [0, 1], [3.5, -1.5]);
  return (
    <section id="historia" className="historia">
      <div className="wrap">
        <div>
          <h2>
            Tehuacán, capital <em>del agua mineral</em> de México
          </h2>
          <div className="prose">
            <p>
              Puebla guarda uno de los tesoros geológicos más importantes del país: los manantiales de Tehuacán. De ese
              mismo suelo brota el agua mineral que, desde 1929, hace a Manzanita Balseca lo que es.
            </p>
            <p>
              La receta sigue siendo la misma, con vainilla de Papantla y azúcar de caña. Casi un siglo después seguimos
              embotellando aquí: el orgullo D Tehuacán, pa’todo México.
            </p>
          </div>
        </div>
        <motion.figure ref={ref} className="rotulo" style={reduced ? undefined : { y, rotate }}>
          <img
            src={rotulo}
            alt="Rótulo de Manzanita Balseca: el orgullo D Tehuacán, Puebla, pa'todo México. Pedidos al 238 382 0420 y 238 224 0221"
            loading="lazy"
            width={1400}
            height={1076}
          />
        </motion.figure>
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

export function Sabor() {
  const db = useContent("ingredientes").items;
  const servir = useContent("servir").items[0];
  const maridaje = useContent("maridaje").items;
  const lista = db.length ? db.map((i) => i.title) : INGREDIENTES;
  const datos = [
    ["Servir", servir ? servir.body || servir.title : "Bien frío, mejor con hielo"],
    ["Maridaje", maridaje.length ? maridaje.slice(0, 3).map((m) => m.title).join(", ") : "Tacos, mole, sobremesa"],
    ["Origen", "Tehuacán, Puebla"],
  ];
  return (
    <section id="sabor" className="sabor">
      <div className="wrap">
        <div>
          <h2>Manzana madura, burbuja honesta</h2>
          <p className="lead">Una sola receta desde 1929. Dulce sin empalagar y con un final limpio a manzana.</p>
          <ul className="ingredientes">
            {lista.map((n, i) => (
              <motion.li
                key={n}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ delay: i * 0.07, duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {n}
              </motion.li>
            ))}
          </ul>
          <dl>
            {datos.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <img
        className="foto"
        src={ingredientes}
        alt="Botella de Manzanita Balseca rodeada de concentrado, azúcar de caña, limón y vainilla de Papantla"
        loading="lazy"
        width={1086}
        height={1448}
      />
    </section>
  );
}

const PRODUCTOS = [
  { cls: "p312", img: b312, name: "312 ml", spec: "Botella PET, para llevar", alt: "Botella PET de 312 ml" },
  { cls: "p600", img: b600, name: "600 ml", spec: "Botella PET individual", alt: "Botella PET de 600 ml" },
  { cls: "ppack", img: pack, name: "12-pack", spec: "12 botellas PET de 600 ml", alt: "12-pack de botellas de 600 ml", href: MERCADO_LIBRE },
];

export function Presentaciones() {
  return (
    <section id="presentaciones" className="presentaciones">
      <div className="wrap head">
        <h2>Para cualquier sed y sobremesa</h2>
        <p className="lead">
          El mismo sabor en tres tamaños: la chica de 312 ml, la de 600 ml y el 12-pack para la fiesta.
        </p>
      </div>
      <ul className="estante">
        {PRODUCTOS.map((p, i) => (
          <motion.li
            key={p.cls}
            className={p.cls}
            initial={{ y: 60, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ delay: i * 0.1, type: "spring", stiffness: 120, damping: 16 }}
          >
            <div className="pieza">
              <img src={p.img} alt={p.alt} loading="lazy" />
            </div>
            <div className="ficha">
              <h3>{p.name}</h3>
              <p>{p.spec}</p>
              {p.href && (
                <a href={p.href} target="_blank" rel="noopener noreferrer">
                  Comprar en MercadoLibre
                </a>
              )}
            </div>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

const PEGADOS = [
  { src: lataMx, c: "e1", r: -9 },
  { src: chapa, c: "e2", r: 12 },
  { src: shirtY, c: "e3", r: -7 },
  { src: diamond, c: "e4", r: 9 },
  { src: shirtW, c: "e5", r: 8 },
  { src: acostada, c: "e6", r: -12 },
  { src: shirtG, c: "e7", r: -5 },
];

export function Comprar() {
  const area = useRef<HTMLElement>(null);
  return (
    <section id="comprar" ref={area} className="comprar">
      {PEGADOS.map((s) => (
        <motion.img
          key={s.c}
          src={s.src}
          alt=""
          className={`pegado ${s.c}`}
          loading="lazy"
          draggable={false}
          drag
          dragConstraints={area}
          dragElastic={0.15}
          whileDrag={{ scale: 1.08 }}
          initial={{ opacity: 0, scale: 1.5, rotate: s.r * 2.5 }}
          whileInView={{ opacity: 1, scale: 1, rotate: s.r }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
        />
      ))}
      <div className="centro">
        <h2>Pide tu caja y brinda</h2>
        <p className="lead">El 12-pack de 600 ml llega a tu puerta. O búscala en abarrotes y refresquerías del sureste.</p>
        <a className="boton" href={MERCADO_LIBRE} target="_blank" rel="noopener noreferrer">
          Comprar en MercadoLibre
        </a>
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
      <div className="wrap">
        <img src={imagotipo} alt="Manzanita Balseca" loading="lazy" />
        <div>
          <h2>Pedidos</h2>
          <a href="tel:+522383820420">238 382 0420</a>
          <a href="tel:+522382240221">238 224 0221</a>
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
        <div>
          <h2>Familia Balseca</h2>
          <span>Manzanita Balseca, refresco</span>
          <span>Agua mineral Balseca</span>
          <span>Productos Balseca S.A.</span>
        </div>
      </div>
      <p className="legal" suppressHydrationWarning>
        © {new Date().getFullYear()} Productos Balseca S.A. Hecho en México con orgullo.
      </p>
    </footer>
  );
}
