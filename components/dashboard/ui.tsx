"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { Logo } from "@/components/landing/brands";
import { Mark } from "@/components/landing/mark";
import { avatars, people, type Source } from "./data";
import { D } from "./dates";

export const ease = [0.23, 1, 0.32, 1] as const;
export const easeInOut = [0.77, 0, 0.175, 1] as const;

const tile =
  "grid shrink-0 place-items-center rounded-[9px] bg-[linear-gradient(180deg,#2b2c31,#1c1d21)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]";

/** The app a thing came from, as a dark iOS-style tile with the real logo. */
export function SourceIcon({ source, size = "size-8" }: { source: Source; size?: string }) {
  if (source === "pinpoint")
    return (
      <span className={`grid ${size} shrink-0 place-items-center rounded-[9px] bg-black shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]`}>
        <Mark className="size-[55%] text-white" />
      </span>
    );
  if (source === "personal")
    return (
      <span className={`${tile} ${size}`}>
        <svg viewBox="0 0 24 24" className="size-[70%]" aria-hidden>
          <rect x="3" y="3.5" width="18" height="17.5" rx="3.5" fill="#fff" />
          <path d="M3 7a3.5 3.5 0 013.5-3.5h11A3.5 3.5 0 0121 7v1.5H3z" fill="#ff3b30" />
          <text x="12" y="18.2" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1c1c1e" fontFamily="var(--font-sans)">
            {D.today.num}
          </text>
        </svg>
      </span>
    );
  return (
    <span className={`${tile} ${size}`}>
      <Logo file={source} tone="original" className={`size-[62%] ${source === "openai" ? "invert" : ""}`} />
    </span>
  );
}

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const tints = ["bg-[#b9a7f5]/25 text-[#d6ccff]", "bg-[#86d4b0]/25 text-[#b2ecd0]", "bg-[#8ab4f8]/25 text-[#c0d6fc]", "bg-[#f29a9a]/25 text-[#ffc4c4]"];
export function Avatar({ name, size = "size-7" }: { name: string; size?: string }) {
  const pic = avatars[name];
  if (pic)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`${base}/avatars/${pic}.svg`} alt={name} title={name} className={`${size} shrink-0 rounded-full ring-2 ring-[#14161c]`} draggable={false} />
    );
  const initials = people[name] ?? name.slice(0, 2).toUpperCase();
  const t = tints[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % tints.length];
  return (
    <span title={name} className={`grid ${size} shrink-0 place-items-center rounded-full text-[10px] font-semibold ring-2 ring-[#14161c] ${t}`}>
      {initials}
    </span>
  );
}
export function Faces({ names, size }: { names: string[]; size?: string }) {
  return (
    <span className="flex -space-x-1.5">
      {names.map((n) => (
        <Avatar key={n} name={n} size={size} />
      ))}
    </span>
  );
}

/** A number that counts to its value, on arrival and whenever it changes. */
export function Num({ value }: { value: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  const still = useReducedMotion();
  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    const start = from.current;
    from.current = value;
    if (still || start === value) {
      node.textContent = String(value);
      return;
    }
    node.textContent = String(start);
    const run = animate(start, value, { duration: 0.7, ease, onUpdate: (v) => (node.textContent = String(Math.round(v))) });
    return () => run.stop();
  }, [value, still]);
  return <span ref={el} aria-label={String(value)} />;
}

/** A surface. Give it an order (`i`) and it rises in after the ones before it. */
export function Panel({ children, className = "", title, aside, i = 0 }: { children: ReactNode; className?: string; title?: ReactNode; aside?: ReactNode; i?: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease, delay: i * 0.05 } }}
      className={`rounded-[16px] border border-white/[0.06] bg-panel ${className}`}
    >
      {title && (
        <header className="flex min-h-11 items-center justify-between gap-3 px-4 pt-1">
          <h2 className="text-[13px] font-medium text-white/55">{title}</h2>
          {aside}
        </header>
      )}
      {children}
    </motion.section>
  );
}

/** A panel that slides in from the right. Escape closes it, and focus goes back where it was. */
export function Sheet({ label, head, onClose, children }: { label: string; head?: ReactNode; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>("[data-close]")?.focus();
    const k = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") close.current();
    };
    window.addEventListener("keydown", k);
    return () => {
      window.removeEventListener("keydown", k);
      before?.focus?.();
    };
  }, []);
  return (
    <>
      <motion.div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.16 } }} onClick={onClose} />
      <motion.aside
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col overflow-y-auto border-l border-white/[0.06] bg-panel p-6 shadow-[0_0_80px_rgba(0,0,0,0.6)]"
        initial={{ x: 40, opacity: 0 }}
        animate={{ x: 0, opacity: 1, transition: { duration: 0.28, ease } }}
        exit={{ x: 30, opacity: 0, transition: { duration: 0.2 } }}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2 text-[13px] text-white/60">{head}</span>
          <button type="button" data-close onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full bg-white/[0.07] hover:bg-white/[0.14]" aria-label="Close">
            <Icon.close />
          </button>
        </div>
        {children}
      </motion.aside>
    </>
  );
}

export function Button({
  children,
  onClick,
  kind = "primary",
  className = "",
  type = "button",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "ghost" | "danger" | "blue";
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const k = {
    primary: "bg-blue text-white hover:bg-[#4a7fff]",
    blue: "bg-blue text-white hover:bg-[#4a7fff]",
    ghost: "bg-white/[0.08] text-white hover:bg-white/[0.14]",
    danger: "bg-alert/15 text-alert hover:bg-alert/25",
  }[kind];
  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.12 }}
      className={`rounded-full px-4 py-2 text-[14px] font-semibold transition-colors disabled:opacity-40 ${k} ${className}`}
    >
      {children}
    </motion.button>
  );
}

/** iOS-style switch; the knob stretches a touch while it travels. */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative inline-flex h-[28px] w-[48px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-200 ${on ? "bg-[#34c759]" : "bg-white/15"}`}
    >
      <motion.span
        className="size-[22px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.35)]"
        initial={false}
        animate={{ x: on ? 20 : 0, scaleX: [1, 1.12, 1] }}
        transition={{ x: { duration: 0.22, ease: easeInOut }, scaleX: { duration: 0.22 } }}
      />
    </button>
  );
}

export function Battery({ level = 0.82 }: { level?: number }) {
  return (
    <svg viewBox="0 0 26 14" className="h-3 w-[22px]" aria-hidden>
      <rect x="0.75" y="0.75" width="21.5" height="12.5" rx="3.5" fill="none" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" />
      <rect x="23.5" y="4.5" width="2" height="5" rx="1" fill="currentColor" fillOpacity="0.5" />
      <rect x="3" y="3" width={17 * level} height="8" rx="1.8" fill="#34c759" />
    </svg>
  );
}

const st = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
type IP = { className?: string };
export const Icon = {
  today: ({ className = "size-[18px]" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st}>
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  ),
  ask: ({ className = "size-[18px]" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st}>
      <path d="M12 3.5l1.6 4.4 4.4 1.6-4.4 1.6L12 15.5l-1.6-4.4L6 9.5l4.4-1.6z" />
      <path d="M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
    </svg>
  ),
  followups: ({ className = "size-[18px]" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st}>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <path d="M8.5 12.2l2.3 2.3 4.7-5" />
    </svg>
  ),
  recordings: ({ className = "size-[18px]" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" />
    </svg>
  ),
  settings: ({ className = "size-[18px]" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st}>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2.2" />
      <circle cx="10" cy="17" r="2.2" />
    </svg>
  ),
  pin: ({ className = "size-3.5" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st} strokeWidth={2}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  ),
  search: ({ className = "size-4" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </svg>
  ),
  send: ({ className = "size-4" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st} strokeWidth={2.4}>
      <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
    </svg>
  ),
  check: ({ className = "size-3.5" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st} strokeWidth={3}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  close: ({ className = "size-4" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st} strokeWidth={2}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  walk: ({ className = "size-4" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st}>
      <circle cx="13" cy="4.5" r="1.8" />
      <path d="M10 21l2-6 3 3v3M8.5 12.5L10 8.5l3.5-1 2.5 3.5 3 1M10 8.5L7 10l-1 3" />
    </svg>
  ),
  back: ({ className = "size-4" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st} strokeWidth={2}>
      <path d="M14.5 6l-6 6 6 6" />
    </svg>
  ),
  pause: ({ className = "size-3.5" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <rect x="6" y="5" width="4.2" height="14" rx="1.4" />
      <rect x="13.8" y="5" width="4.2" height="14" rx="1.4" />
    </svg>
  ),
  chevron: ({ className = "size-4" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st} strokeWidth={2}>
      <path d="M6 9.5l6 6 6-6" />
    </svg>
  ),
  plus: ({ className = "size-4" }: IP) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...st} strokeWidth={2.2}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
};
