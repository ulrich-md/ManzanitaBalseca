import { useEffect, useMemo, useRef, useState } from "react";
import { getMedia, safeUrl, useContent, type Media } from "../lib/content";
import { useReduced } from "../lib/useReduced";

/** Estática de televisión: se dibuja a baja resolución y solo cuando la tele está a la vista. */
function Static() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReduced();
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(c.width, c.height);
    const px = new Uint32Array(img.data.buffer);
    const draw = () => {
      for (let i = 0; i < px.length; i++) {
        const v = (Math.random() * 190) | 0;
        px[i] = 0xff000000 | (v << 16) | (v << 8) | v;
      }
      ctx.putImageData(img, 0, 0);
    };
    draw();
    if (reduced) return;
    let t = 0;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(t);
      if (e.isIntersecting) t = window.setInterval(draw, 70);
    });
    io.observe(c);
    return () => {
      clearInterval(t);
      io.disconnect();
    };
  }, [reduced]);
  return <canvas ref={ref} width={160} height={120} aria-hidden="true" />;
}

function Screen({ media, title, onEnded, loop }: { media: Media; title: string; onEnded: () => void; loop: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const reduced = useReduced();

  useEffect(() => {
    // El video se descarga solo al acercarse y se pausa al salir de pantalla.
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
        else video.current?.pause();
      },
      { rootMargin: "200px" },
    );
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  if (failed)
    return (
      <>
        <Static />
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
            onError={() => setFailed(true)}
          />
        ) : (
          <iframe
            src={media.src}
            title={title || "Manzanita TV"}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ))}
    </div>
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
                  <Static />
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
          <h2>Los eventos de Marco se viven mejor con Manzanita</h2>
          <p className="lead">Aquí pasamos las transmisiones y los momentos que arma Marco.</p>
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
