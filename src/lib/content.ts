import { useEffect, useState } from "react";

/*
 * Contenido editable: se lee de la misma base que usa el /admin de Lovable.
 * La clave es la "publishable", pensada para ser pública. Aquí solo se lee.
 */
const URL_BASE = import.meta.env.VITE_SUPABASE_URL ?? "https://janykjtopvhjmhckqwes.supabase.co";
const KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_FFR0tDV3ElXwlj5QiyehZw_cNDom5Cr";

export type Section = "contenido" | "ingredientes" | "servir" | "maridaje" | "manzanita_tv";

export interface Item {
  id: string;
  section: Section;
  title: string;
  subtitle: string;
  body: string;
  image_url: string | null;
  link_url: string | null;
  created_at: string;
}

let request: Promise<Item[]> | undefined;

function load(): Promise<Item[]> {
  request ??= fetch(
    `${URL_BASE}/rest/v1/site_content_items?select=id,section,title,subtitle,body,image_url,link_url,created_at&order=sort_order.asc,created_at.asc`,
    { headers: { apikey: KEY }, signal: AbortSignal.timeout(10_000) },
  ).then((r) => {
    if (!r.ok) throw new Error(`Contenido no disponible (${r.status})`);
    return r.json() as Promise<Item[]>;
  });
  return request;
}

export type Status = "loading" | "ready" | "error";

export function useContent(section: Section): { items: Item[]; status: Status } {
  const [state, setState] = useState<{ items: Item[]; status: Status }>({ items: [], status: "loading" });
  useEffect(() => {
    let live = true;
    load().then(
      (all) => live && setState({ items: all.filter((i) => i.section === section), status: "ready" }),
      () => live && setState({ items: [], status: "error" }),
    );
    return () => {
      live = false;
    };
  }, [section]);
  return state;
}

/** Solo acepta https: el contenido viene de una base editable y no se confía en él. */
export function safeUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

export type Media = { kind: "video" | "embed"; src: string };

export function getMedia(raw: string | null): Media | null {
  const url = safeUrl(raw);
  if (!url) return null;
  const { hostname, pathname, searchParams } = new URL(url);
  const host = hostname.replace(/^(www|m)\./, "");
  if (/\.(mp4|webm|ogg|mov|m4v)$/i.test(pathname)) return { kind: "video", src: url };
  if (host === "youtube.com" || host === "youtu.be") {
    const id =
      host === "youtu.be" ? pathname.slice(1) : searchParams.get("v") ?? pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1];
    if (id && /^[\w-]{6,}$/.test(id)) return { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (host === "vimeo.com") {
    const id = pathname.match(/^\/(\d+)/)?.[1];
    if (id) return { kind: "embed", src: `https://player.vimeo.com/video/${id}` };
  }
  return null;
}
