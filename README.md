# Manzanita Balseca

Landing de Manzanita Balseca. Vite, React, TypeScript y Motion. El HTML se genera al compilar (`scripts/prerender.mjs`).

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera dist/, listo para cualquier hosting estático
```

- **Contenido editable:** Manzanita TV, Diario, ingredientes, servir y maridaje se leen (solo lectura) de la base del `/admin` de Lovable. Se puede cambiar con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. Si no hay contenido, se usan los textos del código.
- **Enlace de compra y menú:** `src/lib/site.ts`
- **Rótulos vectorizados:** `src/lib/lettering.json`
- **Texturas y escenas 3D:** `arte/` (Blender y Python). El sitio no los necesita para compilar.
- **Líquido del hero:** `src/lib/liquido.ts` (WebGL2). Sin WebGL2 o con movimiento reducido se muestra una versión simple.
