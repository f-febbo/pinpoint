"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Mark } from "@/components/landing/mark";
import { Wordmark } from "@/components/landing/wordmark";
import { useApp, type View } from "./store";
import { Avatar, Battery, Icon, SourceIcon, ease } from "./ui";

const nav: { id: View; label: string; icon: keyof typeof Icon }[] = [
  { id: "today", label: "Today", icon: "today" },
  { id: "ask", label: "Ask Pinpoint", icon: "ask" },
  { id: "followups", label: "Follow-Ups", icon: "followups" },
  { id: "recordings", label: "Recordings", icon: "recordings" },
  { id: "settings", label: "Settings", icon: "settings" },
];

function Count({ v }: { v: View }) {
  const { followups } = useApp();
  if (v !== "followups") return null;
  const n = followups.filter((f) => f.who === "you" && !f.done).length;
  return n ? <span className="ml-auto text-[12px] tabular-nums text-white/45">{n}</span> : null;
}

/** The pin itself: battery, listening switch, and a record button that makes a real (sample) recording. */
function PinCard() {
  const { listening, set, toast, go } = useApp();
  const [rec, setRec] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (rec === null) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [rec]);
  const secs = rec === null ? 0 : Math.max(0, Math.floor((now - rec) / 1000));

  const stop = () => {
    setRec(null);
    const id = `n${Date.now()}`;
    set((s) => ({
      recordings: [
        {
          id,
          title: "Quick Note",
          when: "Today, 2:06 PM",
          length: `0:${String(Math.max(4, secs)).padStart(2, "0")}`,
          place: "Hallway",
          people: ["Frankie Miles"],
          summary: "Book a room for Thursday’s renewal walkthrough with Dana.",
          lines: [
            { who: "Frankie Miles", at: "2:06", text: "Remind me to book a room for Thursday’s renewal walkthrough with Dana.", tag: "Follow-Up" as const },
          ],
        },
        ...s.recordings,
      ],
      followups: [
        { id: `u${Date.now()}`, text: "Book a room for Thursday’s walkthrough", due: "Before Thu", who: "you" as const, source: "pinpoint" as const, heard: "Your quick note, 2:06 PM" },
        ...s.followups,
      ],
    }));
    toast({ title: "Follow-Up Added", body: "Book a room for Thursday’s walkthrough. I’ll remind you Wednesday." });
    go("followups");
  };

  return (
    <div className="rounded-[12px] border border-white/[0.07] bg-white/[0.025] p-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[13px] font-medium">
          <span className="relative grid size-2 place-items-center">
            {listening && <span className="pulse-ring absolute size-2 rounded-full bg-[#34c759]" />}
            <span className={`size-2 rounded-full ${listening ? "bg-[#34c759]" : "bg-white/30"}`} />
          </span>
          Pin Connected
        </span>
        <span className="flex items-center gap-1.5 text-[12px] tabular-nums text-white/60">
          <Battery />
          82%
        </span>
      </div>
      <p className="mt-0.5 text-[12px] text-white/45">{rec !== null ? "Recording a note…" : listening ? "Listening for what matters" : "Listening paused"}</p>

      <div className="mt-3 flex gap-2">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          disabled={!listening}
          onClick={() => (rec === null ? (setRec(Date.now()), setNow(Date.now())) : stop())}
          className={`flex flex-1 items-center justify-center gap-2 rounded-full py-1.5 text-[13px] font-semibold transition-colors disabled:opacity-40 ${
            rec !== null ? "bg-[#ff6f7d] text-white" : "bg-white text-bg hover:bg-white/90"
          }`}
        >
          {rec !== null ? (
            <>
              <span className="size-2 rounded-[2px] bg-white" />
              Stop, 0:{String(secs).padStart(2, "0")}
            </>
          ) : (
            <>
              <span className="size-2 rounded-full bg-[#ff3b30]" />
              Record Note
            </>
          )}
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            setRec(null);
            set({ listening: !listening });
          }}
          className="rounded-full bg-white/[0.08] px-3 text-[13px] font-semibold hover:bg-white/[0.14]"
        >
          {listening ? "Pause" : "Resume"}
        </motion.button>
      </div>
      <AnimatePresence>
        {rec !== null && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 24 }} exit={{ opacity: 0, height: 0 }} className="mt-3 flex items-center justify-between overflow-hidden">
            {Array.from({ length: 22 }, (_, i) => (
              <motion.span
                key={i}
                className="w-[3px] rounded-full bg-[#ff8a95]"
                animate={{ height: [4, 6 + ((i * 7) % 16), 4] }}
                transition={{ duration: 0.8 + (i % 4) * 0.15, repeat: Infinity, delay: i * 0.04 }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Toasts() {
  const { toasts, dismiss } = useApp();
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.button
            type="button"
            key={t.id}
            layout
            onClick={() => dismiss(t.id)}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.3, ease } }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
            className="pointer-events-auto flex w-full items-start gap-3 rounded-[20px] border border-white/[0.14] bg-[rgba(30,34,46,0.92)] p-3.5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_24px_60px_-12px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
          >
            <SourceIcon source="pinpoint" size="size-9" />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-[15px] font-semibold">{t.title}</span>
                <span className="text-[12px] text-white/55">now</span>
              </span>
              <span className="block text-[14px] leading-snug text-white/80">{t.body}</span>
            </span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}

const titles: Record<View, string> = { today: "Today", ask: "Ask Pinpoint", followups: "Follow-Ups", recordings: "Recordings", settings: "Settings" };

/** Sticky bar over every page: where you are, and a shortcut to ask anything. */
function TopBar() {
  const { view, go } = useApp();
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        go("ask");
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go]);
  return (
    <header className="sticky top-0 z-30 hidden h-14 items-center justify-between gap-4 border-b border-white/[0.07] bg-bg/80 px-6 backdrop-blur-xl lg:flex">
      <h1 className="flex items-baseline gap-3 text-[15px] font-semibold">
        {titles[view]}
        {view === "today" && <span className="text-[13px] font-normal tabular-nums text-white/45">Monday, Nov 16</span>}
      </h1>
      {view !== "ask" && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => go("ask")}
          className="flex w-[280px] items-center gap-2.5 rounded-[10px] border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[13px] text-white/45 transition-colors hover:border-white/15 hover:text-white/70"
        >
          <Icon.search className="size-3.5" />
          Ask anything
          <kbd className="ml-auto rounded-[5px] border border-white/10 px-1.5 font-sans text-[11px] text-white/40">⌘K</kbd>
        </motion.button>
      )}
    </header>
  );
}

function Account() {
  const { go } = useApp();
  return (
    <button type="button" onClick={() => go("settings")} className="flex w-full items-center gap-2.5 rounded-[10px] px-2 py-2 text-left hover:bg-white/[0.05]">
      <Avatar name="Frankie Miles" size="size-7" />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[13px] font-medium">Frankie Miles</span>
        <span className="block text-[12px] text-white/45">Personal</span>
      </span>
    </button>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { view, go } = useApp();
  return (
    <div className="app-type min-h-svh bg-bg text-white">
      <Toasts />

      {/* sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-white/[0.07] bg-[#07090f] p-3 lg:flex">
        <Link href="/" className="flex h-10 items-center gap-2 px-2 text-[1.1rem]" aria-label="pinpoint home">
          <Mark className="size-5" />
          <Wordmark />
        </Link>
        <LayoutGroup id="side">
          <nav aria-label="App" className="mt-4 space-y-px">
            {nav.map((n) => {
              const I = Icon[n.icon];
              const on = view === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => go(n.id)}
                  aria-current={on ? "page" : undefined}
                  className={`relative flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-[7px] text-[13.5px] transition-colors ${on ? "text-white" : "text-white/55 hover:text-white"}`}
                >
                  {on && (
                    <motion.span
                      layoutId="side-on"
                      className="absolute inset-0 rounded-[9px] bg-white/[0.07] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                      transition={{ duration: 0.3, ease: [0.77, 0, 0.175, 1] }}
                    />
                  )}
                  <span className="relative">
                    <I className="size-[17px]" />
                  </span>
                  <span className="relative">{n.label}</span>
                  <span className="relative ml-auto">
                    <Count v={n.id} />
                  </span>
                </button>
              );
            })}
          </nav>
        </LayoutGroup>
        <div className="mt-auto space-y-2">
          <PinCard />
          <div className="border-t border-white/[0.06] pt-2">
            <Account />
          </div>
        </div>
      </aside>

      {/* top bar (phones) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/[0.07] bg-bg/85 px-4 backdrop-blur-xl lg:hidden">
        <span className="flex items-center gap-2.5 text-[15px] font-semibold">
          <Link href="/" aria-label="pinpoint home">
            <Mark className="size-5" />
          </Link>
          {titles[view]}
        </span>
        <span className="flex items-center gap-1.5 text-[12px] tabular-nums text-white/60">
          <span className="size-1.5 rounded-full bg-[#34c759]" />
          Pin, 82%
        </span>
      </header>

      <main className="relative pb-28 lg:ml-[240px] lg:pb-10">
        <TopBar />
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
        <div className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6 lg:hidden">
          <PinCard />
        </div>
      </main>

      {/* tab bar (phones) */}
      <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/[0.08] bg-[#07090f]/95 px-1 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur-xl lg:hidden">
        {nav.map((n) => {
          const I = Icon[n.icon];
          const on = view === n.id;
          return (
            <button key={n.id} type="button" onClick={() => go(n.id)} aria-current={on ? "page" : undefined} className={`flex flex-col items-center gap-1 py-1 text-[11px] ${on ? "text-white" : "text-white/50"}`}>
              <I className="size-[20px]" />
              {n.label.replace(" Pinpoint", "")}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
