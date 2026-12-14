"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { integrations } from "@/components/landing/brands";
import { useActions } from "./actions";
import { NOW, fmt, models, rules, type FollowUp } from "./data";
import { D, comingFriday, dueLabel as label, iso, plusDays as plus } from "./dates";
import { ago } from "./derive";
import { FaceLinks, PersonLink } from "./people";
import { useApp } from "./store";
import { Avatar, Button, Icon, Panel, SourceIcon, Switch, ease, easeInOut } from "./ui";

/* ---------- follow-ups ---------- */

/** Due-date picker: quick choices plus a calendar, opening from its button. */
function DuePicker({ value, onChange }: { value: Date | null; onChange: (d: Date | null) => void }) {
  const [open, setOpen] = useState(false);
  const quick: [string, Date | null][] = [
    ["Today", plus(0)],
    ["Tomorrow", plus(1)],
    ["Friday", comingFriday()],
    ["Next Week", plus(7)],
    ["No Date", null],
  ];
  return (
    <div className="relative">
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${value ? "bg-blue/20 text-blue-soft" : "bg-white/[0.07] text-white/70 hover:bg-white/[0.12]"}`}
      >
        <Icon.today className="size-3.5" />
        {value ? label(value) : "Due Date"}
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Choose a due date"
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease } }}
            exit={{ opacity: 0, scale: 0.95, y: -4, transition: { duration: 0.14 } }}
            style={{ transformOrigin: "top right" }}
            className="absolute right-0 top-[calc(100%+8px)] z-20 w-[240px] rounded-[18px] border border-white/[0.08] bg-pop p-2 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.9)]"
          >
            {quick.map(([l, d], i) => (
              <motion.button
                key={l}
                type="button"
                initial={{ opacity: 0, y: -2 }}
                animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03 } }}
                onClick={() => {
                  onChange(d);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left text-[14px] hover:bg-white/[0.07]"
              >
                {l}
                <span className="text-[12px] text-white/45">{d ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : ""}</span>
              </motion.button>
            ))}
            <label className="mt-1 flex items-center justify-between gap-2 border-t border-white/[0.08] px-3 pb-1 pt-2.5 text-[13px] text-white/60">
              Pick a date
              <input
                type="date"
                min={D.today.iso}
                value={value ? iso(value) : ""}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [y, m, d] = e.target.value.split("-").map(Number);
                  onChange(new Date(y, m - 1, d));
                  setOpen(false);
                }}
                className="rounded-[8px] bg-white/[0.08] px-2 py-1 text-[13px] text-white [color-scheme:dark]"
              />
            </label>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Row({ f }: { f: FollowUp }) {
  const { openRecording } = useApp();
  const { toggle } = useActions();
  const urgent = f.due === "Today" || f.due === "Tomorrow" || f.due.startsWith("Before");
  return (
    <motion.li layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.25, ease }} className="flex items-center gap-3 py-2.5">
      <motion.button
        type="button"
        onClick={() => toggle(f)}
        whileTap={{ scale: 0.9 }}
        role="checkbox"
        aria-checked={!!f.done}
        aria-label={f.text}
        animate={{ scale: f.done ? [1, 1.18, 1] : 1 }}
        transition={{ duration: 0.3, ease }}
        className={`grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] transition-colors ${f.done ? "border-[#34c759] bg-[#34c759] text-black" : "border-white/30 hover:border-white/60"}`}
      >
        {f.done && (
          <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28, ease, delay: 0.05 }} />
          </svg>
        )}
      </motion.button>
      <SourceIcon source={f.source} size="size-7" />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[14px] font-medium transition-colors ${f.done ? "text-white/40 line-through" : ""}`}>{f.text}</span>
        {f.heard &&
          (f.rec ? (
            <button type="button" onClick={() => openRecording(f.rec![0], f.rec![1])} className="flex max-w-full items-center gap-1 truncate text-left text-[12px] text-blue-soft/90 hover:text-white">
              <span className="truncate">{f.heard}</span>
              <Icon.back className="size-3 shrink-0 rotate-180" />
            </button>
          ) : (
            <span className="block truncate text-[12px] text-white/45">{f.heard}</span>
          ))}
      </span>
      {f.person && (
        <PersonLink name={f.person} className="hidden !rounded-full sm:block">
          <Avatar name={f.person} size="size-6" />
        </PersonLink>
      )}
      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[12px] font-medium tabular-nums ${urgent ? "bg-white/[0.1] text-white" : "bg-white/[0.05] text-white/55"}`}>{f.due}</span>
    </motion.li>
  );
}

type Tab = "you" | "them" | "done";

export function FollowUpsView() {
  const { followups } = useApp();
  const { addFollowup } = useActions();
  const [draft, setDraft] = useState("");
  const [due, setDue] = useState<Date | null>(null);
  const [tab, setTab] = useState<Tab>("you");
  const lists: Record<Tab, FollowUp[]> = {
    you: followups.filter((f) => f.who === "you" && !f.done),
    them: followups.filter((f) => f.who === "them" && !f.done),
    done: followups.filter((f) => f.done),
  };
  const tabs: [Tab, string][] = [
    ["you", "Waiting on You"],
    ["them", "Waiting on Others"],
    ["done", "Done"],
  ];
  const list = lists[tab];

  const add = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const when = due ? label(due) : "No date";
    addFollowup({ id: `u${Date.now()}`, text, due: when, who: "you", source: "pinpoint", heard: "Added by you" }, due ? `${text}, due ${when === "Today" || when === "Tomorrow" ? when.toLowerCase() : when}.` : text);
    setDraft("");
    setDue(null);
    setTab("you");
  };

  return (
    <div className="max-w-[1100px] px-4 py-5 sm:px-6 lg:py-6">
      <LayoutGroup id="fu-tabs">
        <div role="tablist" aria-label="Follow-ups" className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-[11px] bg-panel p-1">
          {tabs.map(([id, name]) => {
            const on = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(id)}
                className={`relative shrink-0 rounded-[8px] px-3 py-1.5 text-[13px] font-medium transition-colors ${on ? "text-white" : "text-white/55 hover:text-white"}`}
              >
                {on && <motion.span layoutId="fu-tab" className="absolute inset-0 rounded-[8px] bg-white/[0.1]" transition={{ duration: 0.28, ease: easeInOut }} />}
                <span className="relative">
                  {name} <span className="ml-1 tabular-nums text-white/40">{lists[id].length}</span>
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <Panel className="mt-4">
        <form onSubmit={add} className="flex items-center gap-2 border-b border-white/[0.06] py-2 pl-4 pr-2">
          <Icon.plus className="size-4 shrink-0 text-white/45" />
          <label htmlFor="fu-input" className="sr-only">
            Add a follow-up
          </label>
          <input id="fu-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a follow-up" className="min-w-0 flex-1 bg-transparent py-2 text-[14px] outline-none placeholder:text-white/35 focus-visible:outline-none" />
          <DuePicker value={due} onChange={setDue} />
          <Button type="submit" disabled={!draft.trim()} className="!py-1.5 !text-[13px]">
            Add
          </Button>
        </form>
        <ul className="divide-y divide-white/[0.06] px-4">
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((f) => (
              <Row key={f.id} f={f} />
            ))}
          </AnimatePresence>
          {list.length === 0 && <li className="py-6 text-center text-[14px] text-white/50">{tab === "done" ? "Nothing finished yet." : "All caught up."}</li>}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------- recordings ---------- */

const WAVE = Array.from({ length: 64 }, (_, i) => 5 + Math.round(Math.abs(Math.sin(i * 0.55) * 18 + Math.sin(i * 1.7) * 8)));
const tagDot = { Decision: "bg-[#b9a7f5]", "Follow-Up": "bg-blue-soft", Date: "bg-[#86d4b0]" };

export function RecordingsView() {
  const { recordings, focus, setFocus, rules: on } = useApp();
  const [sel, setSel] = useState(recordings[0]?.id);
  const [q, setQ] = useState("");
  // a source or follow-up can send you here, to one recording and the line that matters
  const r = recordings.find((x) => x.id === (focus?.rec ?? sel)) ?? recordings[0];
  const mark = focus && r && focus.rec === r.id ? focus.line : -1;
  const spot = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (mark < 0) return;
    const id = setTimeout(() => spot.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 350);
    return () => clearTimeout(id);
  }, [mark, r?.id]);
  const needle = q.trim().toLowerCase();
  const shown = needle ? recordings.filter((x) => [x.title, x.summary, x.place, ...x.people, ...x.lines.map((l) => l.text)].join(" ").toLowerCase().includes(needle)) : recordings;

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-5 sm:px-6 lg:py-6">
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Panel className="h-fit overflow-hidden lg:sticky lg:top-20">
          <label className="flex items-center gap-2 border-b border-white/[0.06] px-4">
            <Icon.search className="size-3.5 shrink-0 text-white/45" />
            <span className="sr-only">Search recordings</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search recordings" className="min-w-0 flex-1 bg-transparent py-3 text-[14px] outline-none placeholder:text-white/35 focus-visible:outline-none" />
          </label>
          <LayoutGroup id="rec">
            <ul className="p-1.5">
              {shown.length === 0 && <li className="px-3 py-4 text-[13px] text-white/50">No matches.</li>}
              {shown.map((x) => {
                const on = x.id === r?.id;
                return (
                  <li key={x.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSel(x.id);
                        setFocus(null);
                      }}
                      className="relative flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2.5 text-left"
                    >
                      {on && <motion.span layoutId="rec-on" className="absolute inset-0 rounded-[10px] bg-white/[0.07]" transition={{ duration: 0.3, ease: easeInOut }} />}
                      <span className="relative min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold">{x.title}</span>
                        <span className="block truncate text-[12px] text-white/50">{x.when}</span>
                      </span>
                      <span className="relative shrink-0 text-[12px] tabular-nums text-white/45">{x.length}</span>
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
              <Panel className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.01em]">{r.title}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] text-white/55">
                      <Icon.pin />
                      {r.place}, {r.when}, {r.length}
                    </p>
                  </div>
                  <FaceLinks names={r.people} size="size-8" />
                </div>

                <div className="mt-5 flex h-10 items-center justify-between">
                  {WAVE.map((h, i) => (
                    <motion.span
                      key={i}
                      initial={{ scaleY: 0.15, opacity: 0 }}
                      animate={{ scaleY: 1, opacity: 1, transition: { duration: 0.35, ease, delay: 0.1 + i * 0.006 } }}
                      className={`w-[3px] rounded-full ${i > 22 && i < 34 ? "bg-blue-soft" : "bg-white/20"}`}
                      style={{ height: h }}
                    />
                  ))}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-white/45">
                  <Icon.check className="size-3" />
                  {on.delete ? "Transcribed on your phone. The audio deletes itself 24 hours after recording." : "Transcribed on your phone. The audio stays there until you delete it."}
                </p>

                <div className="mt-5 rounded-[12px] bg-raised p-4">
                  <p className="text-[13px] font-semibold text-white/55">Summary</p>
                  <p className="mt-1 text-[15px] leading-relaxed">{r.summary}</p>
                </div>

                <p className="mt-6 text-[13px] font-semibold text-white/55">Transcript</p>
                <ul className="mt-3 space-y-2.5">
                  {r.lines.map((l, i) => (
                    <motion.li
                      key={i}
                      ref={i === mark ? spot : undefined}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03, duration: 0.22 } }}
                      className={`-mx-2 flex gap-3 rounded-[12px] px-2 py-1.5 transition-colors duration-500 ${i === mark ? "bg-blue/[0.14]" : ""}`}
                    >
                      <FaceLinks names={[l.who]} size="size-8" />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-[13px] text-white/55">
                          <PersonLink name={l.who} className="font-semibold text-white/85">
                            {l.who.split(" ")[0]}
                          </PersonLink>
                          <span className="tabular-nums">{l.at}</span>
                          {l.tag && (
                            <span className="flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2 py-0.5 text-[11px] font-medium text-white/75">
                              <span className={`size-1.5 rounded-full ${tagDot[l.tag]}`} />
                              {l.tag}
                            </span>
                          )}
                        </p>
                        <p className={`mt-0.5 text-[14px] leading-relaxed ${l.tag ? "text-white" : "text-white/75"}`}>{l.text}</p>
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
  const { model, rules: on, apps, set, toast, reset, now } = useApp();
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
    <div className="max-w-[1100px] px-4 py-5 sm:px-6 lg:py-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Where Pinpoint Thinks" className="relative">
          <LayoutGroup id="models">
            <ul className="space-y-1 p-3">
              {models.map((m) => {
                const sel = model === m.id;
                return (
                  <li key={m.id}>
                    <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => pick(m.id)} aria-pressed={sel} className="relative flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-left">
                      {sel && <motion.span layoutId="model-on" className="absolute inset-0 rounded-[14px] bg-blue/[0.16]" transition={{ duration: 0.35, ease: easeInOut }} />}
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
                className="absolute inset-x-4 top-16 z-10 rounded-[22px] border border-white/[0.08] bg-pop p-5 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.9)]"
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
                      toast({ icon: p.file, title: `Connected to ${p.name}`, body: "Only question text and notes are shared. Audio never leaves your phone." });
                    }}
                  >
                    Allow
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Panel>

        <Panel i={1} title="Your Rules">
          <ul className="divide-y divide-white/[0.06] px-4">
            {rules.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 py-3 text-[14px]">
                {r.label}
                <Switch label={r.label} on={!!on[r.id]} onChange={(v) => set((s) => ({ rules: { ...s.rules, [r.id]: v } }))} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel i={2} title="Connected Apps" className="md:col-span-2" aside={<span className="text-[13px] text-white/50">{Object.values(apps).filter(Boolean).length} of {integrations.length}</span>}>
          <ul className="grid gap-x-8 px-4 pb-2 sm:grid-cols-2 lg:grid-cols-3">
            {integrations.map((b) => (
              <li key={b.file} className="flex items-center gap-3 border-b border-white/[0.06] py-3">
                <SourceIcon source={b.file} size="size-9" />
                <span className="flex-1">
                  <span className="block text-[15px] font-medium">{b.name}</span>
                  <span className="block text-[13px] text-white/50">{apps[b.file] ? `Synced ${ago((now - NOW) * 60 + 2)}` : "Not connected"}</span>
                </span>
                <Switch label={b.name} on={!!apps[b.file]} onChange={(v) => set((s) => ({ apps: { ...s.apps, [b.file]: v } }))} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel i={3} className="flex items-center justify-between gap-4 p-4 md:col-span-2">
          <div className="flex items-center gap-3">
            <SourceIcon source="pinpoint" size="size-9" />
            <div>
              <p className="text-[14px] font-semibold">Resync from Pin</p>
              <p className="text-[12px] text-white/45">Last synced {fmt(NOW)}</p>
            </div>
          </div>
          <Button
            kind="ghost"
            onClick={() => {
              reset();
              toast({ title: "Resynced", body: "Your schedule, follow-ups and settings match your pin again." });
            }}
          >
            Resync
          </Button>
        </Panel>
      </div>
    </div>
  );
}
