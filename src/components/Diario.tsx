import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import mano from "../assets/mano.webp";
import pack from "../assets/foto-pack.webp";
import manzanas from "../assets/foto-manzanas.webp";
import hojas from "../assets/foto-hojas.webp";
import { safeUrl, useContent } from "../lib/content";

type Nota = { id: string; titulo: string; categoria: string; texto: string; img: string | null };

// Se usan mientras la base no tenga publicaciones.
const BASE: Nota[] = [
  { id: "michelada", titulo: "Michelada con Manzanita", categoria: "Recetas", texto: "Un giro dulce-picante al clásico mexicano: hielo, limón, chamoy y una botella bien fría de Manzanita Balseca.", img: null },
  { id: "promo", titulo: "12-pack a precio de manantial", categoria: "Promociones", texto: "Lleva tu caja de 12 botellas de 600 ml con envío directo. Disponible en MercadoLibre.", img: null },
  { id: "sobremesa", titulo: "Manzanita en la sobremesa", categoria: "Historias", texto: "Domingos largos, comida lenta y un refresco que ha cruzado generaciones en el sureste de México.", img: null },
  { id: "manantial", titulo: "El manantial que lo empezó todo", categoria: "Historias", texto: "Tehuacán, Puebla, corazón del Centro Hidromineral de América. Así nace el agua que da vida al refresco.", img: null },
];

const ARTE = [mano, pack, manzanas, hojas];
const FILTROS = ["Todo", "Recetas", "Promociones", "Historias"];

export function Diario() {
  const [f, setF] = useState("Todo");
  const { items } = useContent("contenido");
  const notas: Nota[] = items.length
    ? items.map((i) => ({ id: i.id, titulo: i.title, categoria: i.subtitle || "Historias", texto: i.body, img: safeUrl(i.image_url) }))
    : BASE;
  const vista = notas.map((n, i) => ({ ...n, i })).filter((n) => f === "Todo" || n.categoria === f);

  return (
    <section id="diario" className="diario">
      <div className="wrap saludo">
        <h2>Recetas y momentos para compartir</h2>
        <div className="filtros" role="group" aria-label="Filtrar el diario">
          {FILTROS.map((x) => (
            <button key={x} aria-pressed={f === x} onClick={() => setF(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>
      <ul className="wrap notas">
        <AnimatePresence mode="popLayout" initial={false}>
          {vista.map((n) => (
            <motion.li
              key={n.id}
              layout
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.3 }}
            >
              <div className={`cuadro c${n.i % 4}`}>
                <img className={n.img || n.i % 4 ? "foto" : "recorte"} src={n.img ?? ARTE[n.i % 4]} alt="" loading="lazy" />
              </div>
              <small>{n.categoria}</small>
              <h3>{n.titulo}</h3>
              <p>{n.texto}</p>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!vista.length && <p className="wrap vacio">Todavía no hay publicaciones en {f.toLowerCase()}.</p>}
    </section>
  );
}
