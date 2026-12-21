import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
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
import aguaFija from "../assets/agua-fija.webp";
import piedras from "../assets/piedras.webp";
import aguaLlena from "../assets/agua-llena.webp";
import { iniciarLiquido } from "../lib/liquido";
import { useReduced } from "../lib/useReduced";
import { Lettering } from "./Lettering";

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
  // Se mide contra .rastro y no contra la ventana: su alto no cambia cuando se esconde la barra del navegador.
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.0005 });

  const lienzo = useRef<HTMLCanvasElement>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const b1 = useRef<HTMLImageElement>(null);
  const b2 = useRef<HTMLImageElement>(null);
  const pie = useRef<HTMLDivElement>(null);
  const [gl, setGl] = useState<boolean | null>(null);

  // Titular: sube y deja pasar a las botellas.
  const copyY = useTransform(p, [0, 0.15], ["0%", "-26%"]);
  const copyO = useTransform(p, [0.05, 0.13], [1, 0]);
  const copyV = useTransform(copyO, (o) => (o < 0.02 ? "hidden" : "visible"));

  // Botellas: se acercan, brindan y regresan. --x va de 0 (orilla) a 1 (centro).
  const near = useTransform(p, [0.05, 0.21, 0.225, 0.27, 0.46], [0, 0.93, 1, 0.97, 0.1]);
  const tiltL = useTransform(p, [0.05, 0.17, 0.225, 0.27, 0.46], [0, -6, 11, 7, -6]);
  const tiltR = useTransform(p, [0.05, 0.17, 0.225, 0.27, 0.46], [0, 6, -11, -7, 6]);

  // Fruta: capas a distinta velocidad.
  const fruitA = useTransform(p, [0, 0.5], [0, -90]);
  const fruitB = useTransform(p, [0, 0.5], [0, 90]);
  const fruitC = useTransform(p, [0, 0.5], [0, -190]);

  // Todo empieza seco. Con el primer scroll brota el agua mineral, sube, llena la pantalla y se vacía sobre la siguiente sección.
  const spring = useTransform(p, [0.015, 0.1], [0, 1]);
  const lemaO = useTransform(p, [0.145, 0.2, 0.31, 0.36], [0, 1, 1, 0]);
  const lemaY = useTransform(p, [0.14, 0.21], [30, 0]);
  const rise = useTransform(p, [0.2, 0.3, 0.48], [0, 0.2, 1]);
  // El vaciado sigue al dedo sin retraso, para que nunca quede agua sobre la siguiente sección.
  const drain = useTransform(scrollYProgress, [0.66, 0.94], [0, 1]);
  const sink = useTransform(scrollYProgress, [0.66, 0.92], ["0lvh", "110lvh"]);
  const lleno = useTransform(p, (v) => (v > 0.57 ? "hidden" : "visible"));
  const memoryO = useTransform(p, [0.485, 0.53, 0.62, 0.66], [0, 1, 1, 0]);
  const memoryY = useTransform(p, [0.485, 0.54], [40, 0]);
  const aguaY = useTransform(() => (rise.get() > 0.98 ? "105%" : `${105 - spring.get() * 105}%`));
  const llenaY = useTransform(() => `${102 - rise.get() * 116 + drain.get() * 124}%`);

  // Respaldo para navegadores donde 100lvh se queda corto frente a la ventana real.
  useEffect(() => {
    const raiz = document.documentElement.style;
    const ajustar = () => {
      raiz.removeProperty("--alto");
      if (!reduced && innerHeight > escenario.current!.offsetHeight + 1) raiz.setProperty("--alto", `${innerHeight}px`);
    };
    ajustar();
    addEventListener("resize", ajustar);
    return () => removeEventListener("resize", ajustar);
  }, [reduced]);

  useEffect(() => {
    if (reduced) return;
    let vivo = true;
    let parar: (() => void) | null = null;
    const c = lienzo.current!;
    const perdido = () => setGl(false);
    c.addEventListener("webglcontextlost", perdido);
    iniciarLiquido(c, {
      stage: escenario.current!,
      bottles: [b1.current!, b2.current!],
      stones: piedras,
      spring: () => spring.get(),
      rise: () => rise.get(),
      drain: () => drain.get(),
      tilt: [() => tiltL.get(), () => tiltR.get()],
      rest: () => c.clientHeight - pie.current!.offsetTop - pie.current!.offsetHeight * 0.8,
    }).then(
      (f) => {
        parar = f;
        if (!vivo) f?.();
        else setGl(!!f);
      },
      () => vivo && setGl(false),
    );
    return () => {
      vivo = false;
      c.removeEventListener("webglcontextlost", perdido);
      parar?.();
    };
  }, [reduced, spring, rise, drain, tiltL, tiltR]);

  // Con movimiento reducido cada capa se queda en su posición de reposo.
  const m = <T, R>(v: T, rest: R) => (reduced ? rest : v);

  return (
    <section id="top" className={`hero${gl ? " vivo" : ""}`}>
      <i className="rastro" ref={track} />
      <div className="stage" ref={escenario}>
        <motion.i className="etiqueta" aria-hidden="true" style={{ visibility: m(lleno, "visible") }} />
        <motion.div className="frame" style={{ visibility: m(lleno, "visible") }}>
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
        </motion.div>

        {gl === false && !reduced && (
          <>
            <motion.img className="fijo agua" src={aguaFija} alt="" style={{ y: aguaY }} />
            <motion.img className="fijo llena" src={aguaLlena} alt="" style={{ y: llenaY }} />
          </>
        )}
        <motion.div className="bottle b312" style={{ "--x": reduced ? 0 : near, y: m(sink, 0), rotate: m(tiltL, 0) } as never}>
          <img ref={b1} src={b312} srcSet={`${b312sm} 282w, ${b312} 565w`} sizes="(max-width: 900px) 34vw, 17vw" alt="Botella de Manzanita Balseca de 312 ml" width={565} height={1380} fetchPriority="high" />
        </motion.div>
        <motion.div ref={pie} className="bottle b600" style={{ "--x": reduced ? 0 : near, y: m(sink, 0), rotate: m(tiltR, 0) } as never}>
          <img ref={b2} src={b600} srcSet={`${b600sm} 226w, ${b600} 452w`} sizes="(max-width: 900px) 30vw, 15vw" alt="Botella de Manzanita Balseca de 600 ml" width={452} height={1374} fetchPriority="high" />
        </motion.div>
        {!reduced && <canvas ref={lienzo} className="lienzo" aria-hidden="true" />}
        <motion.div className="lema" style={{ opacity: m(lemaO, 1), y: m(lemaY, 0) }}>
          <p className="script">todo empieza con</p>
          <h2>Agua mineral de Tehuacán</h2>
        </motion.div>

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
