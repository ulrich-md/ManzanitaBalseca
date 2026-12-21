// Una hoja de 100 x 118: orilla en ondas y calados con forma de manzana, hojas y rombos.
const rombo = (x: number, y: number, r: number) => `M${x} ${y - r}l${r * 0.62} ${r}l${-r * 0.62} ${r}l${-r * 0.62} ${-r}z`;
const HOJA =
  "M0 0H100V104" +
  Array.from({ length: 5 }, () => "a10 11 0 0 1-20 0").join("") +
  "Z" +
  // manzana: dos mitades para que la hoja no se rompa
  "M48 42C40 34 25 37 25 53 25 70 38 82 48 78Z" +
  "M52 42C60 34 75 37 75 53 75 70 62 82 52 78Z" +
  "M52 34C53 25 60 20 69 21 68 30 61 35 52 34Z" +
  [14, 32, 50, 68, 86].map((x) => rombo(x, 11, 5)).join("") +
  [30, 48, 66, 84].flatMap((y) => [rombo(11, y, 6), rombo(89, y, 6)]).join("") +
  [10, 30, 50, 70, 90].map((x) => rombo(x, 100, 6)).join("") +
  [30, 50, 70].map((x) => rombo(x, 89, 4)).join("");

const COLORES = ["#ffd00a", "#f7ecd0", "#f59a1b", "#c9d264"];

export function PapelPicado() {
  return (
    <div className="picado" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <svg key={i} viewBox="0 0 100 118" style={{ animationDelay: `${-(i * 1.7) % 6}s` }}>
          <path d={HOJA} fillRule="evenodd" fill={COLORES[i % 4]} />
        </svg>
      ))}
    </div>
  );
}
