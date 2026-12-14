"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Mark } from "@/components/landing/mark";
import { Wordmark } from "@/components/landing/wordmark";
import { fmt } from "./data";
import { D, spokenDue } from "./dates";
import { clock, quietFor } from "./derive";
import { Palette } from "./palette";
import { People } from "./people";
import { cancelRecording, level, startRecording, stopRecording, taskIn, useRecorder } from "./recorder";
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

/** The pin itself: battery, the listening switch, and a record button that really listens. */
function PinCard() {
  const { listening, set, toast, go, now, rules, setFocus } = useApp();
  const rec = useRecorder();
  const quiet = quietFor(now, rules);
  const [tick, setTick] = useState(0);
  const [bars, setBars] = useState<number[]>(() => Array(22).fill(0));

  const recording = rec.phase === "recording";
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      setTick(Date.now());
      setBars((b) => [...b.slice(1), level()]);
    }, 90);
    return () => clearInterval(id);
  }, [recording]);
  const secs = recording ? Math.max(0, Math.floor((tick - rec.started) / 1000)) : 0;

  const start = () =>
    startRecording().catch(() => toast({ title: "Microphone Is Off", body: "Allow the microphone for this page, then record your note again." }));

  const stop = async () => {
    let heard: { text: string; secs: number };
    try {
      heard = await stopRecording();
    } catch (e) {
      console.warn("pinpoint: transcription failed", e);
      return toast({ title: "Couldn’t Transcribe That", body: "The speech model didn’t load. Check your connection and try again." });
    }
    if (!heard.text) return toast({ title: "Nothing to Save", body: "I didn’t catch any words in that note." });

    const stamp = Date.now();
    const id = `n${stamp}`;
    const at = clock(now);
    const task = taskIn(heard.text);
    const due = spokenDue(heard.text) ?? "No date";
    const fid = `u${stamp}`;
    set((s) => ({
      recordings: [
        {
          id,
          title: "Quick Note",
          when: `Today, ${fmt(now)}`,
          length: `${Math.floor(heard.secs / 60)}:${String(heard.secs % 60).padStart(2, "0")}`,
          place: "Note to self",
          people: ["Frankie Miles"],
          summary: task ? `${task}${due === "No date" ? "" : `, due ${due === "Today" || due === "Tomorrow" ? due.toLowerCase() : due}`}.` : heard.text,
          lines: [{ who: "Frankie Miles", at, text: heard.text, ...(task ? { tag: "Follow-Up" as const } : {}) }],
        },
        ...s.recordings,
      ],
      followups: task ? [{ id: fid, text: task, due, who: "you" as const, source: "pinpoint" as const, heard: `Your note, ${fmt(now)}`, rec: [id, at] as [string, string] }, ...s.followups] : s.followups,
    }));
    toast({
      title: task ? "Follow-Up Added" : "Note Saved",
      body: task ? `${task}${due === "No date" ? "" : `, due ${due === "Today" || due === "Tomorrow" ? due.toLowerCase() : due}`}.` : heard.text,
      undo: () => set((s) => ({ recordings: s.recordings.filter((r) => r.id !== id), followups: s.followups.filter((f) => f.id !== fid) })),
    });
    setFocus({ rec: id, line: 0 });
    go("recordings");
  };

  const status =
    rec.phase === "recording"
      ? "Recording a note…"
      : rec.phase === "transcribing"
        ? rec.modelReady
          ? "Transcribing on this device…"
          : "Getting the speech model…"
        : !listening
          ? "Listening paused"
          : quiet
            ? "Paused at a medical office"
            : "Listening for what matters";
  const on = listening && !quiet;

  return (
    <div className="rounded-[12px] border border-white/[0.07] bg-white/[0.025] p-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[13px] font-medium">
          <span className="relative grid size-2 place-items-center">
            {on && <span className="pulse-ring absolute size-2 rounded-full bg-[#34c759]" />}
            <span className={`size-2 rounded-full ${on ? "bg-[#34c759]" : "bg-white/30"}`} />
          </span>
          Pin Connected
        </span>
        <span className="flex items-center gap-1.5 text-[12px] tabular-nums text-white/60">
          <Battery />
          82%
        </span>
      </div>
      <p className="mt-0.5 text-[12px] text-white/45" role="status">
        {status}
      </p>

      <div className="mt-3 flex gap-2">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          disabled={!on || rec.phase === "transcribing"}
          onClick={() => (recording ? stop() : start())}
          className={`flex flex-1 items-center justify-center gap-2 rounded-full py-1.5 text-[13px] font-semibold tabular-nums transition-colors disabled:opacity-40 ${
            recording ? "bg-[#ff6f7d] text-white" : "bg-white text-bg hover:bg-white/90"
          }`}
        >
          {recording ? (
            <>
              <span className="size-2 rounded-[2px] bg-white" />
              Stop, {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
            </>
          ) : rec.phase === "transcribing" ? (
            "Transcribing…"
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
            cancelRecording();
            set({ listening: !listening });
          }}
          className="rounded-full bg-white/[0.08] px-3 text-[13px] font-semibold hover:bg-white/[0.14]"
        >
          {listening ? "Pause" : "Resume"}
        </motion.button>
      </div>
      <AnimatePresence>
        {recording && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 24 }} exit={{ opacity: 0, height: 0 }} className="mt-3 flex items-center justify-between overflow-hidden" aria-hidden>
            {bars.map((v, i) => (
              <span key={i} className="w-[3px] rounded-full bg-[#ff8a95] transition-[height] duration-100" style={{ height: 3 + Math.round(v * 21) }} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** What just happened, with a way to take it back. */
function Toasts() {
  const { toasts, dismiss, view } = useApp();
  // top of the screen on a phone; bottom centre on a desktop, clear of the side panels and the ask box
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 top-4 z-[70] mx-auto flex w-[400px] max-w-[calc(100vw-2rem)] flex-col gap-2 lg:top-auto lg:left-[240px] ${view === "ask" ? "lg:bottom-28" : "lg:bottom-6"}`}
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const act = t.action ?? (t.undo ? { label: "Undo", run: t.undo } : null);
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1, transition: { duration: 0.28, ease } }}
              exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
              className="pointer-events-auto flex w-full items-center gap-3 rounded-[20px] border border-white/[0.14] bg-[rgba(30,34,46,0.92)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_24px_60px_-12px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
            >
              <button type="button" onClick={() => dismiss(t.id)} aria-label={`Dismiss: ${t.title}`} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                <SourceIcon source={t.icon ?? "pinpoint"} size="size-9" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{t.title}</span>
                  <span className="block text-[14px] leading-snug text-white/80">{t.body}</span>
                </span>
              </button>
              {act && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    act.run();
                    dismiss(t.id);
                  }}
                  className="shrink-0 rounded-full bg-white/[0.1] px-3.5 py-1.5 text-[13px] font-semibold transition-colors hover:bg-white/[0.18]"
                >
                  {act.label}
                </motion.button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

const titles: Record<View, string> = { today: "Today", ask: "Ask Pinpoint", followups: "Follow-Ups", recordings: "Recordings", settings: "Settings" };

/** Sticky bar over every page: where you are, the time, and a shortcut to ask anything. */
function TopBar() {
  const { view, now, setPalette } = useApp();
  return (
    <header className="sticky top-0 z-30 hidden h-14 items-center justify-between gap-4 border-b border-white/[0.07] bg-bg/80 px-6 backdrop-blur-xl lg:flex">
      <h1 className="flex items-baseline gap-3 text-[15px] font-semibold">
        {titles[view]}
        {view === "today" && (
          <span className="text-[13px] font-normal tabular-nums text-white/45">
            {D.today.title}, {fmt(now)}
          </span>
        )}
      </h1>
      {view !== "ask" && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => setPalette(true)}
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

/** ⌘K (or Ctrl K) asks from anywhere. */
function useShortcut() {
  const { setPalette, palette, view } = useApp();
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (view === "ask") document.getElementById("ask-input")?.focus();
        else setPalette(!palette);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [setPalette, palette, view]);
}

/** The logo, alive: its bars breathe while the pin listens and jump while it records. */
function LiveMark() {
  const { listening, now, rules } = useApp();
  const rec = useRecorder();
  const on = listening && !quietFor(now, rules);
  return <Mark className={`size-5 ${on ? "mark-live" : ""} ${rec.phase === "recording" ? "mark-loud" : ""}`} />;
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
  const { view, go, listening, now, rules, setPalette } = useApp();
  useShortcut();
  const on = listening && !quietFor(now, rules);
  return (
    <div className="app-type min-h-svh bg-bg text-white">
      <Toasts />
      <People />
      <Palette />

      {/* sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-white/[0.07] bg-[#07090f] p-3 lg:flex">
        <Link href="/" className="flex h-10 items-center gap-2 px-2 text-[1.1rem]" aria-label="pinpoint home">
          <LiveMark />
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
            <LiveMark />
          </Link>
          {titles[view]}
        </span>
        <span className="flex items-center gap-3 text-[12px] tabular-nums text-white/60">
          <span className="flex items-center gap-1.5">
            <span className={`size-1.5 rounded-full ${on ? "bg-[#34c759]" : "bg-white/30"}`} />
            {on ? "Pin, 82%" : "Pin paused"}
          </span>
          {view !== "ask" && (
            <button type="button" onClick={() => setPalette(true)} aria-label="Ask anything" className="grid size-9 place-items-center rounded-full bg-white/[0.07] text-white">
              <Icon.search />
            </button>
          )}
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
