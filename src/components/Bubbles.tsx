import { useEffect, useRef } from "react";
import type { MotionValue } from "motion/react";

type B = { x: number; y: number; r: number; v: number; phase: number };

/** Burbujas del refresco. Suben siempre y se multiplican conforme avanza el scroll. */
export function Bubbles({ progress }: { progress: MotionValue<number> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0, h = 0, raf = 0, last = 0;
    const list: B[] = [];
    const spawn = (anywhere = false): B => {
      const r = 2 + Math.random() ** 3 * 20;
      return { x: Math.random() * w, y: anywhere ? Math.random() * h : h + r, r, v: 40 + r * 5 + Math.random() * 50, phase: Math.random() * 6.3 };
    };
    const resize = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const frame = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      const p = progress.get();
      const target = Math.round((w < 700 ? 0.55 : 1) * (14 + p * 90));
      while (list.length < target) list.push(spawn(list.length < 14));
      ctx.clearRect(0, 0, w, h);
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        b.y -= b.v * dt * (1 + p);
        const x = b.x + Math.sin(t / 700 + b.phase) * b.r * 0.6;
        if (b.y < -b.r * 2) {
          if (list.length > target) list.splice(i, 1);
          else list[i] = spawn();
          continue;
        }
        ctx.globalAlpha = Math.min(1, (h - b.y) / 120) * 0.85;
        ctx.beginPath();
        ctx.arc(x, b.y, b.r, 0, 6.3);
        ctx.fillStyle = "rgba(255,244,205,.22)";
        ctx.fill();
        ctx.lineWidth = Math.max(1, b.r * 0.09);
        ctx.strokeStyle = "rgba(255,250,228,.8)";
        ctx.stroke();
        if (b.r > 5) {
          ctx.beginPath();
          ctx.arc(x, b.y, b.r * 0.66, 3.5, 4.4);
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [progress]);

  return <canvas ref={ref} className="bubbles" aria-hidden="true" />;
}
