import { useEffect, useRef, useState } from "react";
import imagotipo from "../assets/imagotipo.webp";
import { MERCADO_LIBRE, NAV } from "../lib/site";

/** En celular la compra vive en una barra fija abajo; se guarda solo mientras ya hay otro botón de compra a la vista. */
export function CompraFija() {
  const [ver, setVer] = useState(false);
  const [pasando, setPasando] = useState(false);
  useEffect(() => {
    const vistos = new Set<Element>();
    const revisar = () => setVer(scrollY > innerHeight * 0.05 && !vistos.size);
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.intersectionRatio > 0.95 ? vistos.add(e.target) : vistos.delete(e.target)));
      revisar();
    }, { threshold: [0, 0.96] });
    document.querySelectorAll("main .boton[href*='mercadolibre']").forEach((b) => io.observe(b));
    let reloj = 0;
    const alBajar = () => {
      revisar();
      setPasando(true);
      clearTimeout(reloj);
      reloj = window.setTimeout(() => setPasando(false), 160);
    };
    addEventListener("scroll", alBajar, { passive: true });
    revisar();
    return () => {
      io.disconnect();
      clearTimeout(reloj);
      removeEventListener("scroll", alBajar);
    };
  }, []);
  return (
    <a className={`compra-fija goteo${ver ? " ver" : ""}${pasando ? " pasando" : ""}`} href={MERCADO_LIBRE} target="_blank" rel="noopener noreferrer">
      ¡Compra aquí!<span className="sr"> Abre MercadoLibre en otra pestaña</span>
    </a>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // La barra toma fondo en cuanto el hero se suelta y el contenido empieza a pasar por debajo.
    const hero = document.getElementById("top");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting), { rootMargin: "-94% 0px 0px 0px" });
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const wide = matchMedia("(min-width: 901px)");
    const close = () => setOpen(false);
    document.documentElement.style.overflow = "hidden";
    addEventListener("keydown", key);
    wide.addEventListener("change", close);
    return () => {
      document.documentElement.style.overflow = "";
      removeEventListener("keydown", key);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <header className={`top${solid || open ? " solid" : ""}`}>
      <a href="#top" className="brand" onClick={() => setOpen(false)}>
        <img src={imagotipo} alt="Manzanita Balseca, inicio" />
      </a>
      <button ref={button} className="menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>
        {open ? "Cerrar" : "Menú"}
      </button>
      <nav id="nav" className={open ? "open" : ""} aria-label="Principal">
        {NAV.map(([label, href]) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
        <a className="buy goteo" href={MERCADO_LIBRE} target="_blank" rel="noopener noreferrer">
          ¡Compra aquí!<span className="sr"> Abre MercadoLibre en otra pestaña</span>
        </a>
      </nav>
    </header>
  );
}
