"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { festive, useFestive } from "@/lib/festive";
import { Mark } from "./mark";
import { Wordmark } from "./wordmark";

const links = [
  { href: "#where", label: "Schedule" },
  { href: "#ask", label: "Ask" },
  { href: "#privacy", label: "Privacy" },
];

/** A soft dark glow behind nav text, so it stays readable over anything without a bar. */
function Halo() {
  return <span aria-hidden className="pointer-events-none absolute -inset-x-9 -inset-y-5 -z-10 rounded-full bg-bg/95 blur-lg" />;
}

/** A small pixel santa hat that sits on the logo mark. */
function SantaHat() {
  return (
    <svg viewBox="0 0 32 26" className="pointer-events-none absolute -left-2 -top-[17px] w-[32px] -rotate-12" aria-hidden>
      <path d="M4 19 C 5 9, 12 3, 20 4 C 25 5, 28 9, 28 15 L 25 15 C 24 11, 22 9, 19 9 C 21 13, 22 16, 22 19 Z" fill="#e0303b" />
      <path d="M17 9 C 20 11, 21.5 15, 22 19 L 19 19 C 19 15, 18 12, 17 9 Z" fill="#c4202b" />
      <rect x="2" y="17.5" width="23" height="6" rx="3" fill="#f6f7f9" />
      <circle cx="27" cy="16.5" r="3.6" fill="#f6f7f9" />
    </svg>
  );
}

/** The holiday surprise toggle: a little pixel gift. */
function Surprise() {
  const on = useFestive();
  // nudge until someone finds it: pop toward the bottom left, wiggle, settle back
  const [found, setFound] = useState(false);
  const [nudge, setNudge] = useState(0);
  useEffect(() => {
    if (found || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const first = setTimeout(() => setNudge((n) => n + 1), 1800);
    const id = setInterval(() => setNudge((n) => n + 1), 9000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [found]);
  return (
    <button
      type="button"
      onClick={() => {
        setFound(true);
        festive.toggle();
      }}
      aria-pressed={on}
      aria-label={on ? "Turn off the holiday surprise" : "Holiday surprise"}
      title="Surprise"
      className="press relative grid size-9 place-items-center rounded-full text-white transition-opacity hover:opacity-70"
    >
      <svg key={nudge} viewBox="0 0 16 16" className={`size-[18px] ${nudge > 0 && !found ? "gift-nudge" : ""}`} aria-hidden shapeRendering="crispEdges">
        <path d="M2 7h12v8H2z" fill={on ? "#e0303b" : "currentColor"} />
        <path d="M1 5h14v3H1z" fill={on ? "#f4f4f6" : "currentColor"} opacity={on ? 1 : 0.85} />
        <path d="M7 5h2v10H7z" fill={on ? "#4cd58a" : "#05060d"} />
        <path d="M4 2h3v3H4zM9 2h3v3H9z" fill={on ? "#4cd58a" : "currentColor"} />
      </svg>
    </button>
  );
}

export function Nav() {
  const [open, setOpen] = useState(false);
  const holiday = useFestive();
  const [solid, setSolid] = useState(false);

  // transparent over the hero, solid once you've scrolled past it
  useEffect(() => {
    const hero = document.getElementById("top");
    if (!hero) return;
    const check = () => setSolid(hero.getBoundingClientRect().bottom <= 80);
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${
        solid ? "border-white/[0.08] bg-bg" : "border-transparent bg-transparent"
      }`}
    >
      <nav aria-label="Main" className="isolate flex h-[72px] items-center justify-between px-5 sm:px-8 lg:px-10">
        <a href="#top" className="relative flex items-center gap-2.5 text-[1.3rem] text-white" aria-label="pinpoint home">
          <Halo />
          <span className="relative">
            <Mark className="size-7" />
            {holiday && <SantaHat />}
          </span>
          <Wordmark />
        </a>

        <ul className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
          <Halo />
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="rounded-full px-4 py-2 text-[0.95rem] text-white transition-opacity hover:opacity-70">
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="relative flex items-center gap-2">
          <Halo />
          <Surprise />
          <Link href="/dashboard" className="press hidden text-[0.95rem] font-medium text-white transition-opacity hover:opacity-70 sm:inline">
            Open App
          </Link>
          <span aria-hidden className="mx-1 hidden h-4 w-px bg-white/20 sm:block" />
          <a href="#feedback" className="press text-[0.95rem] font-medium text-white transition-opacity hover:opacity-70">
            Give Feedback
          </a>
          <button
            type="button"
            className="press grid size-10 place-items-center rounded-full text-white md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 7h14M3 13h14" />}
            </svg>
          </button>
        </div>
      </nav>
      {open && (
        <ul id="mobile-menu" className="mx-3 rounded-[20px] border border-white/[0.08] bg-bg/90 px-5 pb-2 backdrop-blur-xl md:hidden">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} onClick={() => setOpen(false)} className="block border-b border-white/[0.08] py-4 text-lg text-white last:border-0">
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <Link href="/dashboard" onClick={() => setOpen(false)} className="block py-4 text-lg font-medium text-white">
              Open App
            </Link>
          </li>
        </ul>
      )}
    </header>
  );
}
