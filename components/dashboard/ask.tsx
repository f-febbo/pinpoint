"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mark } from "@/components/landing/mark";
import { answer, context } from "./answer";
import { generate, load, suggest, useModel, useSuggestions } from "./local-model";
import { suggestions } from "./data";
import { useApp } from "./store";
import { Icon, SourceIcon, ease } from "./ui";

/** Where answers come from. */
function ModelChip() {
  const m = useModel();
  if (m.kind === "ready")
    return (
      <span className="flex items-center gap-2 rounded-full border border-[#34c759]/25 bg-[#34c759]/[0.08] px-2.5 py-1 text-[12px] font-medium text-[#8ee6a8]">
        <span className="relative grid size-2 place-items-center">
          <span className="pulse-ring absolute size-2 rounded-full bg-[#34c759]" />
          <span className="size-2 rounded-full bg-[#34c759]" />
        </span>
        On Device
      </span>
    );
  if (m.kind === "error")
    return (
      <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={load} className="rounded-full bg-white/[0.08] px-3 py-1 text-[12px] font-semibold hover:bg-white/[0.14]">
        Retry
      </motion.button>
    );
  return null;
}

/** Placeholder cards while Pinpoint gets ready. */
function Skeleton({ progress }: { progress?: number }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="grid gap-2 sm:grid-cols-2">
        {[0.72, 0.55, 0.64, 0.8].map((w, i) => (
          <div key={i} className="rounded-[12px] border border-white/[0.06] bg-white/[0.02] p-4">
            <div className="skeleton h-3.5 rounded-full" style={{ width: `${w * 100}%`, animationDelay: `${i * 0.12}s` }} />
            <div className="skeleton mt-2.5 h-3.5 rounded-full" style={{ width: `${w * 55}%`, animationDelay: `${i * 0.12 + 0.06}s` }} />
          </div>
        ))}
      </div>
      {progress !== undefined && (
        <div className="mt-4 flex items-center gap-3 text-[12px] text-white/45">
          <>
            <span className="h-1 w-28 overflow-hidden rounded-full bg-white/10">
              <motion.span className="block h-full rounded-full bg-blue-soft" initial={false} animate={{ width: `${Math.max(4, progress * 100)}%` }} transition={{ duration: 0.3, ease }} />
            </span>
            <span className="tabular-nums">{Math.round(progress * 100)}%</span>
          </>
        </div>
      )}
    </div>
  );
}

export function AskView() {
  const { turns, setTurns, followups, recordings, clash } = useApp();
  const model = useModel();
  const written = useSuggestions();
  const pending = model.kind === "checking" || model.kind === "idle" || model.kind === "loading" || (model.kind === "ready" && !written);
  const shown = written ?? suggestions;

  // once the model is up, have it write the suggestions for Frankie's day
  useEffect(() => {
    if (model.kind === "ready") suggest(context("", followups, recordings, clash).system, suggestions);
  }, [model.kind, followups, recordings, clash]);
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const nextId = useRef(turns.length + 1);
  const input = useRef<HTMLInputElement>(null);
  const busy = turns.some((t) => t.searching || t.live || (t.a && t.by !== "model" && t.shown < t.a.a.split(" ").length));

  useEffect(() => {
    input.current?.focus();
  }, []);

  // stream the newest answer in, word by word
  const last = turns[turns.length - 1];
  useEffect(() => {
    if (!last || last.searching || !last.a || last.by === "model") return;
    const total = last.a.a.split(" ").length;
    if (last.shown >= total) return;
    const id = setTimeout(() => setTurns((ts) => ts.map((t) => (t.id === last.id ? { ...t, shown: t.shown + 1 } : t))), 45);
    return () => clearTimeout(id);
  }, [last, setTurns]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length, last?.shown, last?.searching]);

  const ask = (q: string) => {
    const text = q.trim();
    if (!text || busy || pending) return;
    const id = nextId.current++;
    const patch = (p: Partial<(typeof turns)[number]>) => setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));
    setTurns((ts) => [...ts, { id, q: text, a: null, shown: 0, searching: true, by: model.kind === "ready" ? "model" : "search" }]);
    setDraft("");

    if (model.kind !== "ready") {
      setTimeout(() => patch({ a: answer(text, followups, recordings), searching: false }), 900);
      return;
    }
    // the real thing: a language model running on this device, grounded in the day's data
    const ctx = context(text, followups, recordings, clash);
    generate(ctx.system, text, (full) => patch({ a: { ...ctx.fallback, a: full }, shown: 1e9, searching: false, live: true }))
      .then((full) => patch({ a: { ...ctx.fallback, a: full || ctx.fallback.a }, shown: 1e9, searching: false, live: false }))
      .catch(() => patch({ a: ctx.fallback, shown: 0, searching: false, live: false, by: "search" }));
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(draft);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100svh-120px)] max-w-[800px] flex-col px-4 pt-5 sm:px-6 lg:min-h-[calc(100svh-56px)] lg:pt-6">
      <div className="flex min-h-7 justify-end pb-3">
        <ModelChip />
      </div>

      <div className="flex-1 space-y-6 pb-6">
        {turns.length === 0 &&
          (pending ? (
            <Skeleton
              progress={model.kind === "loading" ? model.progress : undefined}
            />
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {shown.map((s, i) => (
                <motion.button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03, duration: 0.25, ease } }}
                  whileTap={{ scale: 0.97 }}
                  className="rounded-[12px] border border-white/[0.07] bg-[#101219] p-4 text-left text-[14px] transition-colors hover:border-white/20 hover:bg-white/[0.06]"
                >
                  {s}
                </motion.button>
              ))}
            </div>
          ))}

        {turns.map((t) => {
          const words = t.a ? t.a.a.split(" ") : [];
          const done = t.a && !t.live && t.shown >= words.length;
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
                    <motion.p key="s" role="status" aria-label="Pinpoint is working" className="mt-4 flex h-5 items-center gap-1.5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          className="size-2 rounded-full bg-white/70"
                          animate={{ y: [0, -5, 0], opacity: [0.45, 1, 0.45] }}
                          transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut", delay: i * 0.15 }}
                        />
                      ))}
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
        <div className="flex items-center gap-3 rounded-[16px] border border-white/[0.1] bg-[#101219]/95 p-2 pl-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl focus-within:border-blue-soft/70">
          <Icon.search className="size-4 shrink-0 text-white/50" />
          <label htmlFor="ask-input" className="sr-only">
            Ask Pinpoint
          </label>
          <input
            id="ask-input"
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={pending ? "Getting ready…" : "What did we decide about…"}
            disabled={pending}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-2 text-[16px] outline-none placeholder:text-white/35 focus-visible:outline-none"
          />
          <motion.button
            type="submit"
            whileTap={{ scale: 0.92 }}
            disabled={!draft.trim() || busy || pending}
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
