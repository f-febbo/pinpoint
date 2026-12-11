"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mark } from "@/components/landing/mark";
import { answers, suggestions, type Answer } from "./data";
import { PageHead } from "./shell";
import { Icon, Panel, SourceIcon, ease } from "./ui";

type Turn = { id: number; q: string; a: Answer | null; shown: number; searching: boolean };

const fallback: Answer = {
  keys: [],
  q: "",
  a: "I didn’t hear or read anything about that yet. Try asking about the Q1 budget, Dana’s renewal, the launch deck, or where you need to be next.",
  sources: [],
};

function match(q: string): Answer {
  const t = q.toLowerCase();
  let best: Answer | null = null;
  let score = 0;
  for (const a of answers) {
    const s = a.keys.reduce((n, k) => n + (t.includes(k) ? 1 : 0), 0);
    if (s > score) {
      score = s;
      best = a;
    }
  }
  return best ?? fallback;
}

export function AskView() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const input = useRef<HTMLInputElement>(null);
  const busy = turns.some((t) => t.searching || (t.a && t.shown < t.a.a.split(" ").length));

  useEffect(() => input.current?.focus(), []);

  // stream the newest answer in, word by word
  const last = turns[turns.length - 1];
  useEffect(() => {
    if (!last || last.searching || !last.a) return;
    const total = last.a.a.split(" ").length;
    if (last.shown >= total) return;
    const id = setTimeout(() => setTurns((ts) => ts.map((t) => (t.id === last.id ? { ...t, shown: t.shown + 1 } : t))), 45);
    return () => clearTimeout(id);
  }, [last]);

  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [turns.length, last?.shown, last?.searching]);

  const ask = (q: string) => {
    const text = q.trim();
    if (!text || busy) return;
    const id = nextId.current++;
    setTurns((ts) => [...ts, { id, q: text, a: null, shown: 0, searching: true }]);
    setDraft("");
    setTimeout(() => setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, a: match(text), searching: false } : t))), 900);
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(draft);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100svh-120px)] max-w-[860px] flex-col px-4 pt-8 sm:px-8 lg:min-h-svh lg:pt-12">
      <PageHead title="ask pinpoint" sub="Ask about anything you heard, read or scheduled." />

      <div className="flex-1 space-y-6 pb-6">
        {turns.length === 0 && (
          <Panel className="p-6">
            <p className="text-[15px] text-white/70">Try one of these:</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {suggestions.map((s, i) => (
                <motion.button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03, duration: 0.25, ease } }}
                  whileTap={{ scale: 0.97 }}
                  className="rounded-[16px] border border-white/[0.08] bg-white/[0.03] p-4 text-left text-[15px] transition-colors hover:border-white/20 hover:bg-white/[0.06]"
                >
                  {s}
                </motion.button>
              ))}
            </div>
          </Panel>
        )}

        {turns.map((t) => {
          const words = t.a ? t.a.a.split(" ") : [];
          const done = t.a && t.shown >= words.length;
          return (
            <div key={t.id} className="space-y-4">
              <motion.div className="flex justify-end" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease }}>
                <p className="max-w-[85%] rounded-[22px] rounded-br-md bg-blue px-5 py-3 text-[16px] text-white">{t.q}</p>
              </motion.div>
              <div>
                <p className="flex items-center gap-2 text-[14px]">
                  <Mark className="size-4 text-white" />
                  <span className="font-logo font-semibold">pinpoint</span>
                </p>
                <AnimatePresence mode="wait" initial={false}>
                  {t.searching ? (
                    <motion.p key="s" className="mt-3 flex items-center gap-2.5 text-[14px] text-white/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
                      <span className="flex h-4 items-center gap-[3px]">
                        {[0, 1, 2, 3].map((i) => (
                          <motion.span key={i} className="w-[3px] rounded-full bg-blue-soft" animate={{ height: [4, 14, 4] }} transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.1 }} />
                        ))}
                      </span>
                      Searching your conversations and apps
                    </motion.p>
                  ) : (
                    <motion.div key="a" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <p className="mt-3 text-[18px] leading-relaxed">
                        {words.slice(0, t.shown).join(" ")}
                        {!done && <span className="caret ml-1 inline-block size-2 rounded-full bg-white align-middle" />}
                      </p>
                      {done && t.a!.sources.length > 0 && (
                        <ul className="mt-4 flex flex-wrap gap-2">
                          {t.a!.sources.map((s, i) => (
                            <motion.li
                              key={s.label}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03, duration: 0.22, ease } }}
                              className="flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] py-1.5 pl-1.5 pr-3.5 text-[13px]"
                            >
                              <SourceIcon source={s.icon} size="size-6" />
                              {s.label}
                            </motion.li>
                          ))}
                        </ul>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      <form onSubmit={onSubmit} className="sticky bottom-24 z-10 pb-2 lg:bottom-6">
        <div className="flex items-center gap-3 rounded-[20px] border border-white/[0.12] bg-[#14161c]/95 p-2 pl-5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl focus-within:border-blue-soft/70">
          <Icon.search className="size-4 shrink-0 text-white/50" />
          <label htmlFor="ask-input" className="sr-only">
            Ask Pinpoint
          </label>
          <input
            id="ask-input"
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="What did we decide about…"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-2 text-[16px] outline-none placeholder:text-white/35 focus-visible:outline-none"
          />
          <motion.button
            type="submit"
            whileTap={{ scale: 0.92 }}
            disabled={!draft.trim() || busy}
            aria-label="Ask"
            className="grid size-10 place-items-center rounded-full bg-blue text-white transition-opacity disabled:opacity-30"
          >
            <Icon.send />
          </motion.button>
        </div>
      </form>
    </div>
  );
}
