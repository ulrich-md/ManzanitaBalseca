import paths from "../lib/lettering.json";

/** Rótulos vectorizados a partir del arte original de la marca. */
export function Lettering({ name, className }: { name: keyof typeof paths; className?: string }) {
  const { w, h, d } = paths[name];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} aria-hidden="true" focusable="false">
      <path d={d} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
