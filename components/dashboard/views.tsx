"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { integrations } from "@/components/landing/brands";
import { models, rules, type FollowUp } from "./data";
import { PageHead } from "./shell";
import { useApp } from "./store";
import { Button, Faces, Icon, Panel, SourceIcon, Switch, ease, easeInOut } from "./ui";

/* ---------- follow-ups ---------- */

function Row({ f }: { f: FollowUp }) {
  const { set, toast } = useApp();
  const toggle = () => {
    set((s) => ({ followups: s.followups.map((x) => (x.id === f.id ? { ...x, done: !x.done } : x)) }));
    if (!f.done) toast({ title: "Done", body: `${f.text}. Nice work.` });
  };
  return (
    <motion.li layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.25, ease }} className="flex items-center gap-3 py-3">
      <motion.button
        type="button"
        onClick={toggle}
        whileTap={{ scale: 0.9 }}
        role="checkbox"
        aria-checked={!!f.done}
        aria-label={f.text}
        className={`grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors ${f.done ? "border-[#34c759] bg-[#34c759] text-bg" : "border-white/30 hover:border-white/60"}`}
      >
        {f.done && <Icon.check />}
      </motion.button>
      <SourceIcon source={f.source} size="size-8" />
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-medium transition-colors ${f.done ? "text-white/40 line-through" : ""}`}>{f.text}</span>
        {f.heard && <span className="block truncate text-[13px] text-white/50">{f.heard}</span>}
      </span>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium ${f.due === "Today" || f.due.startsWith("Before") ? "bg-blue/20 text-blue-soft" : "bg-white/[0.06] text-white/60"}`}>{f.due}</span>
    </motion.li>
  );
}

export function FollowUpsView() {
  const { followups, set, toast } = useApp();
  const [draft, setDraft] = useState("");
  const mine = followups.filter((f) => f.who === "you" && !f.done);
  const theirs = followups.filter((f) => f.who === "them" && !f.done);
  const done = followups.filter((f) => f.done);

  const add = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    set((s) => ({ followups: [{ id: `u${Date.now()}`, text, due: "No date", who: "you", source: "pinpoint", heard: "Added by you" }, ...s.followups] }));
    setDraft("");
    toast({ title: "Follow-Up Added", body: text });
  };

  return (
    <div className="mx-auto max-w-[860px] px-4 pt-8 sm:px-8 lg:pt-12">
      <PageHead title="follow-ups" sub="Promises and requests, pulled out of your conversations and apps." />

      <form onSubmit={add} className="mb-5 flex items-center gap-3 rounded-[20px] border border-white/[0.1] bg-[#14161c]/95 p-2 pl-4 focus-within:border-blue-soft/70">
        <Icon.plus className="size-4 text-white/50" />
        <label htmlFor="fu-input" className="sr-only">
          Add a follow-up
        </label>
        <input id="fu-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a follow-up" className="min-w-0 flex-1 bg-transparent py-2 text-[15px] outline-none placeholder:text-white/35 focus-visible:outline-none" />
        <Button type="submit" disabled={!draft.trim()}>
          Add
        </Button>
      </form>

      <LayoutGroup>
        <Panel title="Waiting on You" aside={<span className="text-[13px] tabular-nums text-white/50">{mine.length}</span>}>
          <ul className="divide-y divide-white/[0.06] px-5 pb-2 pt-1">
            <AnimatePresence initial={false}>
              {mine.map((f) => (
                <Row key={f.id} f={f} />
              ))}
            </AnimatePresence>
            {mine.length === 0 && <li className="py-4 text-[15px] text-white/60">All caught up.</li>}
          </ul>
        </Panel>

        <Panel className="mt-5" title="Waiting on Others" aside={<span className="text-[13px] tabular-nums text-white/50">{theirs.length}</span>}>
          <ul className="divide-y divide-white/[0.06] px-5 pb-2 pt-1">
            <AnimatePresence initial={false}>
              {theirs.map((f) => (
                <Row key={f.id} f={f} />
              ))}
            </AnimatePresence>
          </ul>
        </Panel>

        {done.length > 0 && (
          <Panel className="mt-5" title="Done" aside={<span className="text-[13px] tabular-nums text-white/50">{done.length}</span>}>
            <ul className="divide-y divide-white/[0.06] px-5 pb-2 pt-1">
              <AnimatePresence initial={false}>
                {done.map((f) => (
                  <Row key={f.id} f={f} />
                ))}
              </AnimatePresence>
            </ul>
          </Panel>
        )}
      </LayoutGroup>
    </div>
  );
}

/* ---------- recordings ---------- */

const WAVE = Array.from({ length: 64 }, (_, i) => 5 + Math.round(Math.abs(Math.sin(i * 0.55) * 18 + Math.sin(i * 1.7) * 8)));
const tagCls = { Decision: "bg-[#b9a7f5]/20 text-[#d6ccff]", "Follow-Up": "bg-blue/20 text-blue-soft", Date: "bg-[#86d4b0]/20 text-[#b2ecd0]" };

export function RecordingsView() {
  const { recordings } = useApp();
  const [sel, setSel] = useState(recordings[0]?.id);
  const r = recordings.find((x) => x.id === sel) ?? recordings[0];

  return (
    <div className="mx-auto max-w-[1180px] px-4 pt-8 sm:px-8 lg:pt-12">
      <PageHead title="recordings" sub="What your pin heard, turned into notes. Raw audio is deleted after 24 hours." />
      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <Panel className="h-fit p-2">
          <LayoutGroup id="rec">
            <ul>
              {recordings.map((x) => {
                const on = x.id === r?.id;
                return (
                  <li key={x.id}>
                    <button type="button" onClick={() => setSel(x.id)} className="relative flex w-full items-start gap-3 rounded-[16px] p-3 text-left">
                      {on && <motion.span layoutId="rec-on" className="absolute inset-0 rounded-[16px] bg-white/[0.07]" transition={{ duration: 0.3, ease: easeInOut }} />}
                      <span className="relative">
                        <SourceIcon source="pinpoint" size="size-9" />
                      </span>
                      <span className="relative min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold">{x.title}</span>
                        <span className="block text-[13px] text-white/55">
                          {x.when}, {x.length}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </LayoutGroup>
        </Panel>

        {r && (
          <AnimatePresence mode="wait">
            <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
              <Panel className="p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">{r.title}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-[14px] text-white/60">
                      <Icon.pin />
                      {r.place}, {r.when}, {r.length}
                    </p>
                  </div>
                  <Faces names={r.people} size="size-8" />
                </div>

                <div className="mt-6 flex h-12 items-center justify-between">
                  {WAVE.map((h, i) => (
                    <span key={i} className={`w-[3px] rounded-full ${i > 22 && i < 34 ? "bg-blue-soft" : "bg-white/20"}`} style={{ height: h }} />
                  ))}
                </div>

                <div className="mt-6 rounded-[18px] bg-white/[0.04] p-4">
                  <p className="text-[13px] font-semibold text-white/55">Summary</p>
                  <p className="mt-1 text-[16px] leading-relaxed">{r.summary}</p>
                </div>

                <p className="mt-6 text-[13px] font-semibold text-white/55">Transcript</p>
                <ul className="mt-3 space-y-4">
                  {r.lines.map((l, i) => (
                    <motion.li key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03, duration: 0.22 } }} className="flex gap-3">
                      <Faces names={[l.who]} size="size-8" />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-[13px] text-white/55">
                          <span className="font-semibold text-white/85">{l.who.split(" ")[0]}</span>
                          <span className="tabular-nums">{l.at}</span>
                          {l.tag && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tagCls[l.tag]}`}>{l.tag}</span>}
                        </p>
                        <p className={`mt-1 text-[15px] leading-relaxed ${l.tag ? "text-white" : "text-white/75"}`}>{l.text}</p>
                      </div>
                    </motion.li>
                  ))}
                </ul>
              </Panel>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

/* ---------- settings ---------- */

export function SettingsView() {
  const { model, rules: on, apps, set, toast, reset } = useApp();
  const [pending, setPending] = useState<string | null>(null);
  const pick = (id: string) => {
    if (id === model) return;
    if (id === "phone") {
      set({ model: id });
      toast({ title: "On This iPhone", body: "Everything stays on your phone from now on." });
    } else setPending(id);
  };
  const p = models.find((m) => m.id === pending);

  return (
    <div className="mx-auto max-w-[1000px] px-4 pt-8 sm:px-8 lg:pt-12">
      <PageHead title="settings" sub="Recordings never leave your phone. You decide what helps answer your questions." />
      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Where Pinpoint Thinks" className="relative">
          <LayoutGroup id="models">
            <ul className="space-y-1 p-3">
              {models.map((m) => {
                const sel = model === m.id;
                return (
                  <li key={m.id}>
                    <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => pick(m.id)} aria-pressed={sel} className="relative flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-left">
                      {sel && <motion.span layoutId="model-on" className="absolute inset-0 rounded-[14px] border border-blue-soft/70 bg-blue/15" transition={{ duration: 0.35, ease: easeInOut }} />}
                      <span className="relative">
                        {m.file ? (
                          <SourceIcon source={m.file} size="size-9" />
                        ) : (
                          <span className="grid size-9 place-items-center rounded-[9px] bg-white/10">
                            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
                              <rect x="6.5" y="2.5" width="11" height="19" rx="2.8" />
                              <path d="M10.5 18.5h3" strokeLinecap="round" />
                            </svg>
                          </span>
                        )}
                      </span>
                      <span className="relative flex-1">
                        <span className="block text-[15px] font-medium">{m.name}</span>
                        {m.note && <span className="block text-[13px] text-white/50">{m.note}</span>}
                      </span>
                      {sel && (
                        <span className="relative grid size-6 place-items-center rounded-full bg-blue text-white">
                          <Icon.check />
                        </span>
                      )}
                    </motion.button>
                  </li>
                );
              })}
            </ul>
          </LayoutGroup>

          <AnimatePresence>
            {p && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1, transition: { duration: 0.22, ease } }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.16 } }}
                style={{ transformOrigin: "30% 40%" }}
                className="absolute inset-x-4 top-16 z-10 rounded-[22px] border border-white/[0.14] bg-[rgba(30,34,46,0.96)] p-5 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
                role="dialog"
                aria-label={`Use ${p.name}?`}
              >
                <div className="flex items-center gap-3">
                  {p.file && <SourceIcon source={p.file} size="size-10" />}
                  <p className="text-[17px] font-semibold">Use {p.name} for questions?</p>
                </div>
                <p className="mt-3 text-[14px] leading-relaxed text-white/80">Pinpoint sends only the text of your question and the notes it needs. Audio stays on this iPhone.</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button kind="ghost" onClick={() => setPending(null)}>
                    Not Now
                  </Button>
                  <Button
                    kind="blue"
                    onClick={() => {
                      set({ model: p.id });
                      setPending(null);
                      toast({ title: `Connected to ${p.name}`, body: "Only question text and notes are shared. Audio never leaves your phone." });
                    }}
                  >
                    Allow
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Panel>

        <Panel title="Your Rules">
          <ul className="divide-y divide-white/[0.06] px-5 pb-2 pt-2">
            {rules.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 py-3.5 text-[15px]">
                {r.label}
                <Switch label={r.label} on={!!on[r.id]} onChange={(v) => set((s) => ({ rules: { ...s.rules, [r.id]: v } }))} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Connected Apps" className="md:col-span-2" aside={<span className="text-[13px] text-white/50">{Object.values(apps).filter(Boolean).length} of {integrations.length}</span>}>
          <ul className="grid gap-x-8 px-5 pb-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
            {integrations.map((b) => (
              <li key={b.file} className="flex items-center gap-3 border-b border-white/[0.06] py-3">
                <SourceIcon source={b.file} size="size-9" />
                <span className="flex-1">
                  <span className="block text-[15px] font-medium">{b.name}</span>
                  <span className="block text-[13px] text-white/50">{apps[b.file] ? "Synced 2 min ago" : "Not connected"}</span>
                </span>
                <Switch label={b.name} on={!!apps[b.file]} onChange={(v) => set((s) => ({ apps: { ...s.apps, [b.file]: v } }))} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="flex items-center justify-between gap-4 p-5 md:col-span-2">
          <div>
            <p className="text-[15px] font-semibold">Start Over</p>
            <p className="text-[13px] text-white/50">Bring back the original schedule, follow-ups and settings.</p>
          </div>
          <Button
            kind="danger"
            onClick={() => {
              reset();
              toast({ title: "Fresh Start", body: "Everything is back the way it was this morning." });
            }}
          >
            Start Over
          </Button>
        </Panel>
      </div>
    </div>
  );
}
