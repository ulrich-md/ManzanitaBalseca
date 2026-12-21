import type { CSSProperties } from "react";
import burbuja from "../assets/burbuja.webp";
import { Aparece } from "./Sections";

// Posición (%), tamaño (px), duración y desfase (s) de cada burbuja que sube por las orillas.
const BURBUJAS = [
  [4, 46, 17, 0], [9, 18, 13, 6], [15, 28, 19, 11], [47, 14, 15, 3], [60, 24, 20, 9], [88, 20, 14, 2], [93, 54, 19, 8], [97, 26, 16, 13],
];

/** El agua del hero sigue hacia abajo: de dónde viene y los números de la casa. */
export function Agua() {
  return (
    <section className="manantial" id="agua">
      <div className="burbujas" aria-hidden="true">
        {BURBUJAS.map(([x, w, d, r]) => (
          <img key={x} src={burbuja} alt="" width={240} height={240} loading="lazy" style={{ left: `${x}%`, width: w, "--d": `${d}s`, "--r": `${-r}s` } as CSSProperties} />
        ))}
      </div>
      <div className="wrap">
        <Aparece className="origen">
          <h2>El corazón del Centro Hidromineral de América</h2>
          <p>
            Puebla guarda uno de los tesoros geológicos más importantes del país: los manantiales de Tehuacán. De ese mismo suelo
            brota el agua mineral que hace a Manzanita Balseca lo que es.
          </p>
        </Aparece>
        <dl className="cifras">
          <Aparece className="mayor">
            <dt>Año de fundación</dt>
            <dd>1929</dd>
          </Aparece>
          <Aparece delay={0.1}>
            <dt>Años embotellando en Tehuacán</dt>
            <dd>96+</dd>
          </Aparece>
          <Aparece delay={0.2}>
            <dt>Ingredientes reales</dt>
            <dd>4</dd>
          </Aparece>
        </dl>
        <Aparece className="cierre">
          <p>La misma fórmula, la misma burbuja, el mismo sabor que ya tomaba tu abuela.</p>
          <p className="script">el orgullo D Tehuacán, Puebla, pa’ todo México</p>
        </Aparece>
      </div>
    </section>
  );
}
