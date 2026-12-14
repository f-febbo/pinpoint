"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Mark } from "@/components/landing/mark";
import { useActions } from "./actions";
import { answer, context } from "./answer";
import { models, suggestions, type Answer, type AnswerSource } from "./data";
import { D } from "./dates";
import { upNext } from "./derive";
import { generate, load, suggest, useModel, useSuggestions } from "./local-model";
import { useApp, type Turn } from "./store";
import { Button, Icon, SourceIcon, ease } from "./ui";

let seq = 1;

/** Asking, from anywhere: the on-device model when it's up, quick search until then. */
export function useAsk() {
  const { turns, setTurns, followups, recordings, clash, now, routing } = useApp();
  const model = useModel();
  const busy = turns.some((t) => t.searching || t.live || (t.a && t.by !== "model" && t.shown < t.a.a.split(" ").length));

  const ask = (q: string): number | null => {
    const text = q.trim();
    if (!text || busy) return null;
    const id = seq++;
    const know = { followups, recordings, clash, now, routing };
    const patch = (p: Partial<Turn>) => setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));
    setTurns((ts) => [...ts, { id, q: text, a: null, shown: 0, searching: true, by: model.kind === "ready" ? "model" : "search" }]);

    if (model.kind !== "ready") {
      setTimeout(() => patch({ a: answer(text, know), searching: false }), 900);
      return id;
    }
    // a language model running on this device, grounded in the day's data
    const ctx = context(text, know);
    generate(ctx.system, text, (full) => patch({ a: { ...ctx.fallback, a: full }, shown: 1e9, searching: false, live: true }))
      .then((full) => patch({ a: { ...ctx.fallback, a: full || ctx.fallback.a }, shown: 1e9, searching: false, live: false }))
      .catch(() => patch({ a: ctx.fallback, shown: 0, searching: false, live: false, by: "search" }));
    return id;
  };
  return { ask, busy, model };
}

/** Mounted once: types out quick-search answers, and has the model write its suggestions as soon as it's up. */
export function AskRuntime() {
  const { turns, setTurns, followups, recordings, clash, now, routing } = useApp();
  const model = useModel();

  const last = turns[turns.length - 1];
  useEffect(() => {
    if (!last || last.searching || !last.a || last.by === "model") return;
    const total = last.a.a.split(" ").length;
    if (last.shown >= total) return;
    const id = setTimeout(() => setTurns((ts) => ts.map((t) => (t.id === last.id ? { ...t, shown: t.shown + 1 } : t))), 45);
    return () => clearTimeout(id);
  }, [last, setTurns]);

  useEffect(() => {
    if (model.kind === "ready") suggest(context("", { followups, recordings, clash, now, routing }).system, suggestions);
  }, [model.kind, followups, recordings, clash, now, routing]);
  return null;
}

/** Where answers come from: this device, or the model chosen in Settings. */
export function ModelChip() {
  const m = useModel();
  const { model, go } = useApp();
  const chosen = models.find((x) => x.id === model);
  if (chosen?.file)
    return (
      <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => go("settings")} className="flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] py-1 pl-1 pr-3 text-[12px] font-medium text-white/80 hover:bg-white/[0.08]">
        <SourceIcon source={chosen.file} size="size-5" />
        Using {chosen.name}
      </motion.button>
    );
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
  if (m.kind === "loading")
    return (
      <span className="flex items-center gap-2.5 text-[12px] tabular-nums text-white/45" role="status">
        Loading on-device model
        <span className="h-1 w-20 overflow-hidden rounded-full bg-white/10">
          <motion.span className="block h-full rounded-full bg-blue-soft" initial={false} animate={{ width: `${Math.max(4, m.progress * 100)}%` }} transition={{ duration: 0.3, ease }} />
        </span>
        {Math.round(m.progress * 100)}%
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

/** Placeholder cards while the model writes its suggestions. */
function Skeleton() {
  return (
    <div aria-busy="true" className="grid gap-2 sm:grid-cols-2">
      {[0.72, 0.55, 0.64, 0.8].map((w, i) => (
        <div key={i} className="rounded-[12px] border border-white/[0.06] bg-white/[0.02] p-4">
          <div className="skeleton h-3.5 rounded-full" style={{ width: `${w * 100}%`, animationDelay: `${i * 0.12}s` }} />
          <div className="skeleton mt-2.5 h-3.5 rounded-full" style={{ width: `${w * 55}%`, animationDelay: `${i * 0.12 + 0.06}s` }} />
        </div>
      ))}
    </div>
  );
}

/** The questions offered before you've asked anything: a skeleton until the model has written them. */
export function useOffered() {
  const model = useModel();
  const written = useSuggestions();
  const pending = model.kind === "checking" || model.kind === "idle" || model.kind === "loading" || (model.kind === "ready" && !written);
  return { pending, list: written ?? suggestions };
}

/** A source you can follow back to where Pinpoint got it. */
function SourceChip({ s, i }: { s: AnswerSource; i: number }) {
  const { openRecording, go, setPalette } = useApp();
  const cls = "flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] py-1.5 pl-1.5 pr-3.5 text-[13px]";
  const inner = (
    <>
      <SourceIcon source={s.icon} size="size-6" />
      {s.label}
    </>
  );
  const to = s.rec ?? s.view;
  return (
    <motion.li initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03, duration: 0.22, ease } }}>
      {to ? (
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            setPalette(false);
            if (s.rec) openRecording(s.rec[0], s.rec[1]);
            else go(s.view!);
          }}
          className={`${cls} transition-colors hover:border-white/25 hover:bg-white/[0.08]`}
        >
          {inner}
          <Icon.back className="-mr-1 size-3.5 rotate-180 text-white/45" />
        </motion.button>
      ) : (
        <span className={cls}>{inner}</span>
      )}
    </motion.li>
  );
}

/** When an answer is about something you can settle, settle it right there. */
function AnswerActions({ a }: { a: Answer }) {
  const { clash, routing, now } = useApp();
  const { moveClash, keepClash, startRoute } = useActions();
  if (a.action === "clash")
    return clash === "open" ? (
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={moveClash}>Move to {D.tue.short}</Button>
        <Button kind="ghost" onClick={keepClash}>
          Keep Both
        </Button>
      </div>
    ) : (
      <p className="mt-4 flex items-center gap-2 text-[13px] text-[#7fe3a4]">
        <Icon.check />
        {clash === "moved" ? `Moved to ${D.tue.long} at 3:30` : "Keeping both"}
      </p>
    );
  if (a.action === "route") {
    const { next } = upNext(now, clash);
    if (routing)
      return (
        <p className="mt-4 flex items-center gap-2 text-[13px] text-[#7fe3a4]">
          <Icon.check />
          On your way
        </p>
      );
    if (next?.walk)
      return (
        <div className="mt-4">
          <Button kind="blue" onClick={() => startRoute(next)}>
            Start Route
          </Button>
        </div>
      );
  }
  return null;
}

/** One question and its answer: dots while it works, then the words, the sources, and anything you can do. */
export function Exchange({ t, compact = false }: { t: Turn; compact?: boolean }) {
  const words = t.a ? t.a.a.split(" ") : [];
  const done = t.a && !t.live && t.shown >= words.length;
  return (
    <div className="space-y-4">
      <motion.div className="flex justify-end" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease }}>
        <p className={`max-w-[85%] rounded-[22px] rounded-br-md bg-blue text-white ${compact ? "px-4 py-2 text-[14px]" : "px-5 py-3 text-[16px]"}`}>{t.q}</p>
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
              <p className={`mt-3 leading-relaxed ${compact ? "text-[15px]" : "text-[18px]"}`}>
                {words.slice(0, t.shown).join(" ")}
                {!done && <span className="caret ml-1 inline-block size-2 rounded-full bg-white align-middle" />}
              </p>
              {done && <AnswerActions a={t.a!} />}
              {done && t.a!.sources.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {t.a!.sources.map((s, i) => (
                    <SourceChip key={s.label} s={s} i={i} />
                  ))}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function AskView() {
  const { turns } = useApp();
  const { ask, busy } = useAsk();
  const { pending, list } = useOffered();
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
  }, []);

  const last = turns[turns.length - 1];
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length, last?.shown, last?.searching]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (ask(draft) !== null) setDraft("");
  };

  return (
    <div className="mx-auto flex min-h-[calc(100svh-120px)] max-w-[800px] flex-col px-4 pt-5 sm:px-6 lg:min-h-[calc(100svh-56px)] lg:pt-6">
      <div className="flex min-h-7 justify-end pb-3">
        <ModelChip />
      </div>

      <div className="flex-1 space-y-6 pb-6">
        {turns.length === 0 &&
          (pending ? (
            <Skeleton />
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {list.map((s, i) => (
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

        {turns.map((t) => (
          <Exchange key={t.id} t={t} />
        ))}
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
