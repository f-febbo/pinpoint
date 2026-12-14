"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Exchange, ModelChip, useAsk, useOffered } from "./ask";
import { useApp } from "./store";
import { Icon, ease } from "./ui";

/** Ask from wherever you are: the answer comes back over the page you were on. */
function Box() {
  const { setPalette, turns, go } = useApp();
  const { ask, busy } = useAsk();
  const { pending, list } = useOffered();
  const [draft, setDraft] = useState("");
  const [mine, setMine] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const t = turns.find((x) => x.id === mine);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    input.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPalette(false);
    };
    window.addEventListener("keydown", k);
    return () => {
      window.removeEventListener("keydown", k);
      before?.focus?.();
    };
  }, [setPalette]);

  const send = (q: string) => {
    const id = ask(q);
    if (id === null) return;
    setMine(id);
    setDraft("");
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(draft);
  };

  return (
    <>
      <motion.div className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.14 } }} onClick={() => setPalette(false)} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Ask Pinpoint"
        initial={{ opacity: 0, scale: 0.95, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.2, ease } }}
        exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14 } }}
        style={{ transformOrigin: "50% 0%" }}
        className="fixed left-1/2 top-[12vh] z-[61] flex max-h-[76vh] w-[640px] max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-col overflow-hidden rounded-[18px] border border-white/[0.12] bg-[#12141c] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_40px_100px_-20px_rgba(0,0,0,0.95)]"
      >
        <form onSubmit={onSubmit} className="flex items-center gap-3 border-b border-white/[0.07] px-4">
          <Icon.search className="size-4 shrink-0 text-white/50" />
          <label htmlFor="palette-input" className="sr-only">
            Ask Pinpoint
          </label>
          <input
            id="palette-input"
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask anything you heard, read or scheduled"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-4 text-[16px] outline-none placeholder:text-white/35 focus-visible:outline-none"
          />
          <motion.button type="submit" whileTap={{ scale: 0.92 }} disabled={!draft.trim() || busy} aria-label="Ask" className="grid size-8 shrink-0 place-items-center rounded-full bg-blue text-white transition-opacity disabled:opacity-30">
            <Icon.send className="size-3.5" />
          </motion.button>
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {t ? (
            <Exchange t={t} compact />
          ) : pending ? (
            <ul className="space-y-1" aria-busy="true">
              {[0.6, 0.45, 0.52, 0.66].map((w, i) => (
                <li key={i} className="px-3 py-2.5">
                  <div className="skeleton h-3.5 rounded-full" style={{ width: `${w * 100}%`, animationDelay: `${i * 0.12}s` }} />
                </li>
              ))}
            </ul>
          ) : (
            <ul>
              {list.map((s, i) => (
                <motion.li key={s} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03, duration: 0.2, ease } }}>
                  <button type="button" onClick={() => send(s)} className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[14px] text-white/80 transition-colors hover:bg-white/[0.06] hover:text-white">
                    <Icon.ask className="size-4 shrink-0 text-white/40" />
                    {s}
                  </button>
                </motion.li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-2.5 text-[12px] text-white/40">
          <span className="flex items-center gap-3">
            <span>
              <kbd className="rounded-[5px] border border-white/10 px-1.5 font-sans">Esc</kbd> to close
            </span>
            {t && (
              <button
                type="button"
                onClick={() => {
                  setPalette(false);
                  go("ask");
                }}
                className="font-medium text-blue-soft hover:text-white"
              >
                Open in Ask
              </button>
            )}
          </span>
          <ModelChip />
        </div>
      </motion.div>
    </>
  );
}

export function Palette() {
  const { palette } = useApp();
  return <AnimatePresence>{palette && <Box />}</AnimatePresence>;
}
