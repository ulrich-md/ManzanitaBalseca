import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import appleWhole from "../assets/apple-whole.webp";
import appleR from "../assets/apple-r.webp";
import slice from "../assets/slice.webp";
import branch from "../assets/branch.webp";
import leaf from "../assets/leaf.webp";
import leafS from "../assets/leaf-s.webp";
import b312 from "../assets/bottle-312.webp";
import b600 from "../assets/bottle-600.webp";
import b312sm from "../assets/bottle-312-sm.webp";
import b600sm from "../assets/bottle-600-sm.webp";
import { MERCADO_LIBRE } from "../lib/site";
import { useReduced } from "../lib/useReduced";
import { Bubbles } from "./Bubbles";
import { Lettering } from "./Lettering";

const WAVE = "M0 40C120 5 240 5 360 40S600 75 720 40 960 5 1080 40 1320 75 1440 40V90H0Z";

function Liquid({ y, className }: { y: MotionValue<string>; className: string }) {
  return (
    <motion.div className={`liquid ${className}`} style={{ y }} aria-hidden="true">
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d={WAVE} />
      </svg>
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d={WAVE} />
      </svg>
    </motion.div>
  );
}

function Rays({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 76 98" className={`rays${flip ? " flip" : ""}`} aria-hidden="true">
      <path pathLength="1" d="M74 32 26 3" />
      <path pathLength="1" d="M71 54 2 47" />
      <path pathLength="1" d="M71 78 17 95" />
    </svg>
  );
}

export function Hero() {
  const track = useRef<HTMLElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.0005 });

  // Titular: sube y deja pasar a las botellas.
  const copyY = useTransform(p, [0, 0.36], ["0%", "-34%"]);
  const copyO = useTransform(p, [0.14, 0.34], [1, 0]);
  const copyV = useTransform(copyO, (o) => (o < 0.02 ? "hidden" : "visible"));

  // Botellas: se acercan, brindan y regresan. --x va de 0 (orilla) a 1 (centro).
  const near = useTransform(p, [0.08, 0.42, 0.5, 0.8], [0, 1, 1, 0.12]);
  const tiltL = useTransform(p, [0.08, 0.36, 0.42, 0.5, 0.8], [0, -5, 11, 8, -7]);
  const tiltR = useTransform(p, [0.08, 0.36, 0.42, 0.5, 0.8], [0, 5, -11, -8, 7]);
  const clink = useTransform(p, [0.4, 0.44, 0.52], [0, 1, 0]);
  const clinkS = useTransform(p, [0.4, 0.5], [0.5, 1.25]);

  // Fruta: capas a distinta velocidad.
  const fruitA = useTransform(p, [0, 0.7], [0, -90]);
  const fruitB = useTransform(p, [0, 0.7], [0, 130]);
  const fruitC = useTransform(p, [0, 0.7], [0, -190]);

  // Refresco que llena la etiqueta.
  const back = useTransform(p, [0.3, 0.82], ["102%", "-12%"]);
  const front = useTransform(p, [0.34, 0.9], ["104%", "58%"]);
  const memoryO = useTransform(p, [0.74, 0.88], [0, 1]);
  const memoryY = useTransform(p, [0.74, 0.92], [70, 0]);

  // Con movimiento reducido cada capa se queda en su posición de reposo.
  const m = <T, R>(v: T, rest: R) => (reduced ? rest : v);

  return (
    <section id="top" ref={track} className="hero">
      <div className="stage">
        <div className="frame">
          <i className="dots" aria-hidden="true" />
          <svg className="arch" viewBox="0 0 1458 249" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0H735V249C480 247 440 165 330 95 260 50 200 35 0 28Z" fill="var(--naranja)" />
            <path d="M1458 0H735V249C990 247 1040 165 1150 95 1220 50 1270 35 1458 28Z" fill="var(--lima)" />
            <path d="M0 0H1458M735 0V249M0 28C200 35 260 50 330 95 440 165 480 247 735 249 990 247 1040 165 1150 95 1220 50 1270 35 1458 28" className="hair" />
          </svg>

          <motion.div className="fruit left" style={{ y: m(fruitA, 0) }}>
            <img className="apple" src={appleWhole} alt="" width={540} height={760} />
          </motion.div>
          <motion.div className="fruit left" style={{ y: m(fruitB, 0) }}>
            <img className="slice" src={slice} alt="" width={416} height={734} />
          </motion.div>
          <motion.div className="fruit right" style={{ y: m(fruitC, 0) }}>
            <img className="branch" src={branch} alt="" width={406} height={634} />
            <img className="leaf" src={leaf} alt="" width={262} height={188} />
          </motion.div>
          <motion.div className="fruit right" style={{ y: m(fruitB, 0) }}>
            <img className="apple2" src={appleR} alt="" width={418} height={710} />
          </motion.div>

          <motion.div className="copy" style={{ y: m(copyY, 0), opacity: m(copyO, 1), visibility: m(copyV, "visible") }}>
            <p className="enjoy">
              <Rays />
              <Lettering name="disfrutala" />
              <span className="sr">¡Disfrútala!</span>
              <Rays flip />
            </p>
            <h1>
              <span className="l1">De Tehuacán</span> <span className="l2">para todos</span>{" "}
              <span className="l3">
                <small>los</small> días
              </span>
              <img src={leafS} alt="" className="s1" width={112} height={60} />
              <img src={leafS} alt="" className="s2" width={112} height={60} />
              <img src={leafS} alt="" className="s3" width={112} height={60} />
            </h1>
            <a className="cta" href={MERCADO_LIBRE} target="_blank" rel="noopener noreferrer">
              <Lettering name="compralo" />
              <span className="sr">¡Cómpralo ahora! Abre MercadoLibre en otra pestaña</span>
            </a>
          </motion.div>

          <motion.div className="claims" style={{ opacity: m(copyO, 1) }}>
            <p className="claim rojo">
              Sabor <Lettering name="autentico" />
              <span className="sr">auténtico</span> manzanita
            </p>
            <p className="claim verde">
              Hecho con <Lettering name="aguaMineral" />
              <span className="sr">agua mineral</span> de Tehuacán
            </p>
          </motion.div>

          <p className="band">Refresco sabor Manzanita Balseca de Tehuacán</p>
        </div>

        {!reduced && <Liquid y={back} className="back" />}
        <motion.div className="bottle b312" style={{ "--x": reduced ? 0 : near, rotate: m(tiltL, 0) } as never}>
          <img src={b312} srcSet={`${b312sm} 282w, ${b312} 565w`} sizes="(max-width: 900px) 34vw, 17vw" alt="Botella de Manzanita Balseca de 312 ml" width={565} height={1380} fetchPriority="high" />
        </motion.div>
        <motion.div className="bottle b600" style={{ "--x": reduced ? 0 : near, rotate: m(tiltR, 0) } as never}>
          <img src={b600} srcSet={`${b600sm} 226w, ${b600} 452w`} sizes="(max-width: 900px) 30vw, 15vw" alt="Botella de Manzanita Balseca de 600 ml" width={452} height={1374} fetchPriority="high" />
        </motion.div>
        {!reduced && (
          <motion.svg className="clink" viewBox="-50 -50 100 100" style={{ opacity: clink, scale: clinkS }} aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d={i % 2 ? "M0-24V-36" : "M0-24V-46"} transform={`rotate(${i * 30})`} />
            ))}
          </motion.svg>
        )}
        {!reduced && <Liquid y={front} className="front" />}
        {!reduced && <Bubbles progress={p} />}

        <motion.div className="memory" style={{ opacity: m(memoryO, 1), y: m(memoryY, 0) }}>
          <p className="script">refrescante desde 1929</p>
          <h2>Un trago, una memoria</h2>
          <p>
            Manzanita Balseca sabe a feria del pueblo, a comida de domingo y a tarde caliente de Puebla. Es el refresco que
            tu abuela ya pedía.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
