// Escribe el HTML ya renderizado dentro de dist/index.html (SEO y primera pintura rápida).
import { readFile, writeFile, rm } from "node:fs/promises";

const { render } = await import(new URL("../dist-ssr/entry-server.js", import.meta.url));
const file = new URL("../dist/index.html", import.meta.url);
const html = await readFile(file, "utf8");
if (!html.includes("<!--app-->")) throw new Error("No se encontró el marcador <!--app--> en dist/index.html");
await writeFile(file, html.replace("<!--app-->", () => render()));
await rm(new URL("../dist-ssr", import.meta.url), { recursive: true });
console.log("prerender: dist/index.html listo");
