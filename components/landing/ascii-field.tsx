"use client";

import { useEffect, useRef, type RefObject } from "react";
import { festive } from "@/lib/festive";

const RAMP = " .·:-=+*#%@";
// the mark's five bars, in a 24-unit box (same geometry as <Mark />)
const BARS = [
  { x: 3.7, top: 7.6, bottom: 13.4 },
  { x: 7.85, top: 3.6, bottom: 17.6 },
  { x: 12, top: 1.4, bottom: 22.6 },
  { x: 16.15, top: 3.6, bottom: 17.6 },
  { x: 20.3, top: 7.6, bottom: 13.4 },
];

/**
 * A slow-moving ASCII field with the Pinpoint pin drawn in pixels at its
 * center. The pin's position comes from `anchor`, so layout stays in CSS.
 */
export function AsciiField({
  anchor,
  burst,
}: {
  anchor: RefObject<HTMLElement | null>;
  /** performance.now() of the latest conversion; sends an accent ripple out from the pin */
  burst?: RefObject<number>;
}) {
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
    let pin = { x: 0, y: 0, r: 120 };
    let raf = 0;
    let last = 0;
    let visible = true;
    const t0 = performance.now();
    // snow for the holiday surprise: x as a fraction of width, speed, sway phase
    const flakes = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), v: 0.04 + Math.random() * 0.08, p: Math.random() * 6.28, big: Math.random() < 0.25 }));

    const measure = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = c.getBoundingClientRect();
      w = r.width;
      h = r.height;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const a = anchor.current?.getBoundingClientRect();
      if (a) pin = { x: a.left - r.left + a.width / 2, y: a.top - r.top + a.height / 2, r: a.width / 2 };
    };

    const draw = (now: number) => {
      const age = burst?.current ? (now - burst.current) / 1000 : 99;
      const wave = age < 1.4 ? { r: pin.r + age * 520, k: 1 - age / 1.4 } : null;
      const t = (now - t0) / 1000;
      const merry = festive.get();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = `500 ${CELL - 3}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const cols = Math.ceil(w / CELL);
      const rows = Math.ceil(h / CELL);
      const glowR = pin.r * 3.2;

      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * CELL + CELL / 2;
          const y = j * CELL + CELL / 2;
          const dx = x - pin.x;
          const dy = y - pin.y;
          const d = Math.hypot(dx, dy);
          if (d < pin.r + CELL * 0.5) continue; // the pin is drawn in pixels below

          // drifting interference pattern, brighter near the pin
          const n =
            Math.sin(i * 0.21 + t * 0.6) * Math.cos(j * 0.17 - t * 0.4) +
            Math.sin((i + j) * 0.09 + t * 0.3) * 0.6;
          const ring = Math.sin(d / 18 - t * 1.6) * 0.5 + 0.5; // ripples moving outward
          const glow = Math.exp(-((d / glowR) ** 2));
          // brightness from the center out: high at the pin, low in between, high again
          // toward the rectangular edges of the screen, where it pulses too
          const ex = Math.abs(x / w - 0.5) * 2;
          const ey = Math.abs(y / h - 0.5) * 2;
          const rect = Math.max(ex, ey);
          const edge = Math.min(1, Math.max(0, (rect - 0.45) / 0.5)) ** 1.2;
          const pulse = Math.sin(rect * 9 - t * 1.4) * 0.5 + 0.5;
          const hit = wave ? Math.max(0, 1 - Math.abs(d - wave.r) / 26) * wave.k : 0;
          let b = hit * 0.7 + 0.14 + 0.08 * n + glow * (0.3 + 0.25 * ring) + edge * (0.29 + 0.22 * pulse); // ~30% dimmer than the center
          if (b < 0.08) continue;
          b = Math.min(1, b);

          const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(b * RAMP.length * 1.4))];
          if (ch === " ") continue;
          // cantaloupe accent: a warm band along the bottom, and the crests of the ripples near the pin
          const crest = ring > 0.9 ? glow * (ring - 0.9) * 10 : 0;
          const warm = Math.min(1, Math.max(0, (y / h - 0.72) / 0.28) * (1 - glow) + crest + hit * 1.5);
          // festive: the blue field turns pine green and the cantaloupe accent turns holly red
          const [c1, c2] = merry ? [[46, 168, 96], [232, 52, 64]] : [[46, 107, 255], [255, 164, 102]];
          const r = Math.round(c1[0] + (c2[0] - c1[0]) * warm);
          const g = Math.round(c1[1] + (c2[1] - c1[1]) * warm);
          const bl = Math.round(c1[2] + (c2[2] - c1[2]) * warm);
          ctx.fillStyle = `rgba(${r},${g},${bl},${Math.min(0.85, 0.08 + b * 0.9)})`;
          ctx.fillText(ch, x, y);
        }
      }

      // the pin, in pixels
      const P = 6; // pixel size
      const scale = (pin.r * 1.25) / 24;
      const ox = pin.x - 12 * scale;
      const oy = pin.y - 12 * scale;
      const breathe = reduce ? 1 : 0.92 + 0.08 * Math.sin(t * 2.2);
      for (let py = pin.y - pin.r; py <= pin.y + pin.r; py += P) {
        for (let px = pin.x - pin.r; px <= pin.x + pin.r; px += P) {
          const cx = px + P / 2;
          const cy = py + P / 2;
          const d = Math.hypot(cx - pin.x, cy - pin.y);
          if (d > pin.r) continue;
          const ux = (cx - ox) / scale;
          const uy = (cy - oy) / scale;
          let bar = false;
          for (let k = 0; k < BARS.length; k++) {
            const B = BARS[k];
            const mid = (B.top + B.bottom) / 2;
            const half = ((B.bottom - B.top) / 2) * (k === 2 ? breathe : 2 - breathe);
            if (Math.abs(ux - B.x) <= 1.45 && Math.abs(uy - mid) <= half) {
              bar = true;
              break;
            }
          }
          const jitter = reduce ? 0 : (Math.sin(px * 12.9898 + py * 78.233 + Math.floor(t * 6)) * 43758.5453) % 1;
          if (bar) {
            ctx.fillStyle = `rgba(238,241,248,${0.9 + 0.1 * Math.abs(jitter)})`;
          } else if (d > pin.r - P * 1.5) {
            const flash = age < 0.5 ? 1 - age / 0.5 : 0; // the rim lights up as a notification goes in
            const rim = merry ? [90, 200, 120] : [109, 151, 255];
            ctx.fillStyle = `rgba(${Math.round(rim[0] + (255 - rim[0]) * flash)},${Math.round(rim[1] + (164 - rim[1]) * flash)},${Math.round(rim[2] + (102 - rim[2]) * flash)},${0.55 + 0.3 * Math.abs(jitter) + 0.15 * flash})`; // rim
          } else {
            const shade = 0.55 + 0.25 * (1 - d / pin.r) + 0.08 * jitter;
            ctx.fillStyle = `rgba(${Math.round(14 * shade + 8)},${Math.round(20 * shade + 10)},${Math.round(48 * shade + 24)},1)`;
          }
          ctx.fillRect(px + 0.5, py + 0.5, P - 1, P - 1);
        }
      }

      // holiday surprise: a pixel santa hat on the pin, and snow drifting down
      if (merry) {
        // drawn on a grid of hat-pixels (u px each), brim resting on the pin's top edge
        const u = Math.max(3, Math.round(pin.r / 31));
        const cx0 = pin.x;
        const brimY = pin.y - pin.r * 0.86;
        const px = (gx: number, gy: number, col: string) => {
          ctx.fillStyle = col;
          ctx.fillRect(Math.round(cx0 + gx * u) + 0.5, Math.round(brimY + gy * u) + 0.5, u - 1, u - 1);
        };
        // body: a soft dome that narrows into a tip flopping over to the right
        const ROWS = 20;
        for (let row = 1; row <= ROWS; row++) {
          const k = row / ROWS;
          const half = 19.5 * Math.sqrt(1 - k ** 1.6) + 1.5; // rounded shoulders, not a straight cone
          const lean = 13 * k ** 2.4; // the tip bends over
          for (let gx = Math.round(-half + lean); gx <= Math.round(half + lean); gx++) {
            const shade = gx > half * 0.35 + lean ? "#c4202b" : "#e0303b"; // a little form shading on the right
            px(gx, -row, shade);
          }
        }
        // the droop: a short curl hanging down past the tip
        for (let i = 0; i <= 6; i++) {
          const a = (i / 6) * Math.PI * 0.6;
          const gx = Math.round(14 + Math.sin(a) * 5);
          const gy = Math.round(-ROWS - 1 + (1 - Math.cos(a)) * 6);
          for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) px(gx + dx, gy + dy, "#e0303b");
        }
        // fur brim with rounded ends
        for (let gx = -23; gx <= 23; gx++)
          for (let gy = -2; gy <= 3; gy++) {
            const end = Math.abs(gx) - 20;
            if (end > 0 && (gy + 0.5) ** 2 / 9 + end ** 2 / 9 > 1) continue;
            px(gx, gy, (gx * 3 + gy * 5) % 7 === 0 ? "#dfe3ea" : "#f6f7f9");
          }
        // pom-pom
        for (let gx = -4; gx <= 4; gx++)
          for (let gy = -4; gy <= 4; gy++) if (gx * gx + gy * gy <= 15) px(19 + gx, -15 + gy, gx + gy > 3 ? "#dfe3ea" : "#f6f7f9");
        ctx.font = `600 ${CELL}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        for (const f of flakes) {
          const fy = ((f.y + t * f.v) % 1) * (h + 40) - 20;
          const fx = (f.x + Math.sin(t * 0.8 + f.p) * 0.01) * w;
          ctx.fillStyle = `rgba(255,255,255,${f.big ? 0.85 : 0.5})`;
          ctx.fillText(f.big ? "*" : "·", fx, fy);
        }
      }

      // the pin's status light: green while it's listening
      const lx = pin.x + pin.r * 0.52;
      const ly = pin.y + pin.r * 0.56;
      const on = reduce ? 1 : 0.8 + 0.2 * Math.sin(t * 3);
      const gx = Math.round(lx / P) * P;
      const gy = Math.round(ly / P) * P;
      const led = merry ? "232,52,64" : "76,213,138";
      ctx.fillStyle = `rgba(${led},${0.3 * on})`;
      ctx.fillRect(gx - P, gy - P, P * 4 - 1, P * 4 - 1);
      ctx.fillStyle = `rgba(${led},${on})`;
      ctx.fillRect(gx + 0.5, gy + 0.5, P * 2 - 1, P * 2 - 1);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 66) return; // ~15fps is plenty for a texture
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
    if (anchor.current) ro.observe(anchor.current);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(c);
    if (!reduce) raf = requestAnimationFrame(loop);
    const unsub = festive.subscribe(() => draw(performance.now()));
    return () => {
      unsub();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [anchor, burst]);

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />;
}
