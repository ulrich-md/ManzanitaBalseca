import { useEffect, useMemo, useRef, useState } from "react";
import { getMedia, safeUrl, useContent, type Media } from "../lib/content";
import { useReduced } from "../lib/useReduced";

function Screen({ media, title, onEnded, loop }: { media: Media; title: string; onEnded: () => void; loop: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const reduced = useReduced();

  useEffect(() => {
    // El video se descarga solo al acercarse y se pausa al salir de pantalla.
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
        else video.current?.pause();
      },
      { rootMargin: "600px" },
    );
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    // Si el celular no precarga (ahorro de energía), se deja ver el botón de reproducir.
    if (!near || ready) return;
    const t = setTimeout(() => setReady(true), 6000);
    return () => clearTimeout(t);
  }, [near, ready]);

  if (failed)
    return (
      <>
        <i className="ajuste" aria-hidden="true" />
        <p className="aviso">
          <b>Sin señal</b>No pudimos reproducir este video.
        </p>
      </>
    );
  return (
    <div ref={box} className="media">
      {near &&
        (media.kind === "video" ? (
          <video
            ref={video}
            src={media.src}
            aria-label={title}
            controls
            playsInline
            muted
            autoPlay={!reduced}
            loop={loop}
            onEnded={onEnded}
            onLoadedData={() => setReady(true)}
            onError={() => setFailed(true)}
          />
        ) : (
          <iframe
            src={media.src}
            title={title || "Manzanita TV"}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setReady(true)}
          />
        ))}
      {!ready && (
        <div className="sintonia">
          <i className="ajuste" aria-hidden="true" />
          <p className="aviso" role="status">
            <b>Sintonizando</b>Ya casi empieza
          </p>
        </div>
      )}
    </div>
  );
}

/** Carpeta tejida a gancho, como la de casa de la abuela. */
function Carpeta() {
  return (
    <svg className="carpeta" aria-hidden="true">
      <pattern id="gancho" width="28" height="30" patternUnits="userSpaceOnUse">
        <path
          fillRule="evenodd"
          d="M0 0H28V14A14 15 0 0 1 0 14ZM4 3V8H10V3ZM18 3V8H24V3ZM14 11A8 8 0 0 0 14 26 8 8 0 0 0 14 11ZM14 14A4.500 4.500 0 0 1 14 23 4.500 4.500 0 0 1 14 14Z"
        />
      </pattern>
      <rect width="100%" height="30" fill="url(#gancho)" />
    </svg>
  );
}

export function Tv() {
  const { items, status } = useContent("manzanita_tv");
  const channels = useMemo(
    () => items.map((i) => ({ ...i, media: getMedia(i.link_url), href: safeUrl(i.link_url) })),
    [items],
  );
  const playable = channels.filter((c) => c.media);
  const [n, setN] = useState(0);
  const [turn, setTurn] = useState(0);
  const current = playable[n % Math.max(playable.length, 1)];
  const go = (d: number) => {
    setTurn((t) => t + d);
    if (playable.length) setN((c) => (c + d + playable.length) % playable.length);
  };

  return (
    <section id="tv" className="tv">
      <div className="wrap">
        <div className="tele">
          <svg className="antena" viewBox="0 0 200 110" aria-hidden="true">
            <path d="M100 110 38 10M100 110 162 10" />
            <circle cx="38" cy="10" r="6" />
            <circle cx="162" cy="10" r="6" />
          </svg>
          <div className="mueble">
            <Carpeta />
            <div className="pantalla">
              {current?.media ? (
                <Screen
                  key={current.id}
                  media={current.media}
                  title={current.title}
                  loop={playable.length < 2}
                  onEnded={() => go(1)}
                />
              ) : (
                <>
                  <i className="ajuste" aria-hidden="true" />
                  <p className="aviso" role="status">
                    {status === "loading" ? (
                      <>
                        <b>Sintonizando</b>Buscando la programación
                      </>
                    ) : (
                      <>
                        <b>Sin señal</b>
                        {status === "error" ? "No pudimos cargar la programación." : "Muy pronto encendemos la transmisión."}
                      </>
                    )}
                  </p>
                </>
              )}
              <i className="vidrio" aria-hidden="true" />
            </div>
            <div className="panel">
              <span className="placa">Manzanita TV</span>
              <span className="rejilla" aria-hidden="true" />
              {playable.length > 1 ? (
                <>
                  <button onClick={() => go(-1)} aria-label="Canal anterior" style={{ rotate: `${turn * 40 - 30}deg` }} />
                  <button onClick={() => go(1)} aria-label="Canal siguiente" style={{ rotate: `${turn * 40 + 30}deg` }} />
                </>
              ) : (
                <>
                  <i className="perilla" style={{ rotate: "-30deg" }} />
                  <i className="perilla" style={{ rotate: "30deg" }} />
                </>
              )}
            </div>
          </div>
        </div>
        <div className="guia">
          <h2>Los eventos de Marco, en la tele de la casa</h2>
          <p className="lead">Aquí pasamos las transmisiones y los momentos que arma con la gente.</p>
          {channels.length > 0 && (
            <ol>
              {channels.map((c) => {
                const i = playable.indexOf(c);
                const inner = (
                  <>
                    {c.subtitle && <small>{c.subtitle}</small>}
                    <b>{c.title}</b>
                    {c.body && <span>{c.body}</span>}
                  </>
                );
                return (
                  <li key={c.id}>
                    {i >= 0 ? (
                      <button aria-pressed={c === current} onClick={() => setN(i)}>
                        {inner}
                      </button>
                    ) : c.href ? (
                      <a href={c.href} target="_blank" rel="noopener noreferrer">
                        {inner}
                      </a>
                    ) : (
                      <div>{inner}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
