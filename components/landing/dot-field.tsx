"use client";

import { useEffect, useRef } from "react";

const RAMP = " .·:-=+*#%@";

/**
 * The hero's ASCII texture, without the pin: a slow drift that glows around a
 * focus point (fractions of the box) and fades out toward the top and bottom.
 */
export function DotField({ focus = { x: 0.5, y: 0.5 }, strength = 1 }: { focus?: { x: number; y: number }; strength?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const CELL = 14;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let visible = false;
    const t0 = performance.now();

    const measure = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = c.getBoundingClientRect();
      w = r.width;
      h = r.height;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    };

    const draw = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = `500 ${CELL - 3}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const fx = focus.x * w;
      const fy = focus.y * h;
      const R = Math.max(w, h) * 0.42;
      for (let j = 0; j < Math.ceil(h / CELL); j++) {
        for (let i = 0; i < Math.ceil(w / CELL); i++) {
          const x = i * CELL + CELL / 2;
          const y = j * CELL + CELL / 2;
          const d = Math.hypot(x - fx, y - fy);
          const n = Math.sin(i * 0.21 + t * 0.6) * Math.cos(j * 0.17 - t * 0.4) + Math.sin((i + j) * 0.09 + t * 0.3) * 0.6;
          const ring = Math.sin(d / 20 - t * 1.2) * 0.5 + 0.5;
          const glow = Math.exp(-((d / R) ** 2));
          const vfade = Math.min(1, y / (h * 0.18), (h - y) / (h * 0.18)); // blend into neighbouring sections
          const b = (0.1 + 0.06 * n + glow * (0.28 + 0.18 * ring)) * vfade * strength;
          if (b < 0.07) continue;
          const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(b * RAMP.length * 1.4))];
          if (ch === " ") continue;
          const warm = ring > 0.92 ? glow * (ring - 0.92) * 9 : 0;
          const r = Math.round(46 + 209 * warm);
          const g = Math.round(107 + 57 * warm);
          const bl = Math.round(255 - 153 * warm);
          ctx.fillStyle = `rgba(${r},${g},${bl},${Math.min(0.7, 0.06 + b * 0.8)})`;
          ctx.fillText(ch, x, y);
        }
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 80) return;
      last = now;
      draw(now);
    };
    measure();
    draw(performance.now());
    const ro = new ResizeObserver(() => {
      measure();
      draw(performance.now());
    });
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(c);
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [focus.x, focus.y, strength]);

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />;
}
