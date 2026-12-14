"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Logo } from "@/components/landing/brands";
import { NOW, feed, span, today, type CalEvent, type Feed } from "./data";
import { useApp, type View } from "./store";
import { Row } from "./views";
import { Button, Faces, Icon, Panel, SourceIcon, ease } from "./ui";

const sourceName: Record<string, string> = {
  "google-calendar": "Google Calendar",
  "microsoft-outlook": "Outlook",
  "microsoft-teams": "Teams",
  "zoom-icon": "Zoom",
  personal: "Personal Calendar",
};

function MiniMap({ live }: { live: boolean }) {
  return (
    <svg viewBox="0 0 300 120" preserveAspectRatio="xMidYMid slice" className="block h-[104px] w-full" aria-hidden>
      <rect width="300" height="120" fill="#1c2130" />
      <path d="M0 40H300M0 88H300M80 0V120M196 0V120" stroke="#283043" strokeWidth="10" />
      <rect x="94" y="52" width="88" height="26" rx="4" fill="#22362b" />
      <path d="M36 100 C 70 100, 80 66, 128 66 S 196 34, 250 30" fill="none" stroke="#2b3a5c" strokeWidth="6" strokeLinecap="round" />
      <motion.path
        d="M36 100 C 70 100, 80 66, 128 66 S 196 34, 250 30"
        fill="none"
        stroke="#4285f4"
        strokeWidth="6"
        strokeLinecap="round"
        initial={false}
        animate={{ pathLength: live ? 1 : 0.02 }}
        transition={{ duration: 1.2, ease }}
      />
      <circle cx="36" cy="100" r="7" fill="#4285f4" stroke="#fff" strokeWidth="2.5" />
      <path d="M250 14c-6 0-10 4.5-10 10 0 7.5 10 16 10 16s10-8.5 10-16c0-5.5-4-10-10-10z" fill="#ea4335" />
      <circle cx="250" cy="24" r="3.5" fill="#fff" />
    </svg>
  );
}

function NextUp() {
  const { routing, set, toast } = useApp();
  return (
    <Panel className="overflow-hidden" title="Next Up" aside={<span className="text-[13px] font-medium tabular-nums text-blue-soft">in 24 min</span>}>
      <div className="flex items-start justify-between gap-3 p-4">
        <div>
          <p className="text-[18px] font-semibold leading-tight">Budget Review</p>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-white/60">
            <Icon.pin />
            Hudson 204, 2:30 PM
          </p>
        </div>
        <SourceIcon source="google-calendar" size="size-8" />
      </div>
      <MiniMap live={routing} />
      <div className="flex items-center gap-3 px-4 py-3">
        <SourceIcon source="google-maps" size="size-8" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[14px] font-semibold">{routing ? "On your way" : "Leave by 2:18"}</p>
          <p className="text-[13px] text-white/60">{routing ? "Arriving at 2:30, right on time" : "12 min walk to Hudson 204"}</p>
        </div>
        <Button
          kind={routing ? "ghost" : "blue"}
          onClick={() => {
            set({ routing: !routing });
            if (!routing) toast({ title: "Route Started", body: "Walking to Hudson 204. I’ll ping you if anything changes." });
          }}
        >
          {routing ? "End" : "Start Route"}
        </Button>
      </div>
    </Panel>
  );
}

function Clash() {
  const { clash, set, toast } = useApp();
  return (
    <Panel
      className={`flex flex-col transition-colors ${clash === "open" ? "!border-[#ff6f7d]/40" : ""}`}
      title="Conflict"
      aside={
        clash === "open" ? (
          <span className="text-[13px] font-medium tabular-nums text-[#ff9aa4]">3:30 PM</span>
        ) : (
          <span className="text-[13px] font-medium text-[#7fe3a4]">Resolved</span>
        )
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {clash === "open" ? (
          <motion.div key="open" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="flex flex-1 flex-col p-4">
            <p className="text-[18px] font-semibold leading-tight">Dana overlaps the dentist</p>
            <div className="mt-3 space-y-2">
              {[today[4], today[5]].map((e) => (
                <div key={e.id} className="flex items-center gap-3 rounded-[10px] border border-[#ff6f7d]/25 bg-[#ff6f7d]/[0.05] px-3 py-2">
                  <SourceIcon source={e.source} size="size-8" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="text-[14px] font-semibold">{e.title}</p>
                    <p className="text-[12px] tabular-nums text-white/55">{span(e)}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-white/65">You and Dana are both free Tuesday at 3:30.</p>
            <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
              <Button
                onClick={() => {
                  set({ clash: "moved" });
                  toast({ title: "Dana Accepted", body: "Your 1:1 is now Tuesday at 3:30, so the dentist is clear." });
                }}
              >
                Move to Tue
              </Button>
              <Button
                kind="ghost"
                onClick={() => {
                  set({ clash: "kept" });
                  toast({ title: "Kept Both", body: "I’ll remind you to wrap up with Dana at 3:40 so you make the dentist." });
                }}
              >
                Keep Both
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="done" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease } }} className="flex flex-1 flex-col p-4">
            <p className="text-[18px] font-semibold leading-tight">
              {clash === "moved" ? "1:1 with Dana is Tuesday" : "Keeping both"}
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-white/65">
              {clash === "moved"
                ? "Dana accepted the new time, Tuesday at 3:30. Your afternoon is clear after the budget review."
                : "You’ll get a nudge at 3:40 to wrap up with Dana and head to Dr. Lee’s at 210 Main St."}
            </p>
            <div className="mt-auto pt-4">
              <Button kind="ghost" onClick={() => set({ clash: "open" })}>
                Undo
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  );
}

function EventCard({ e, onOpen }: { e: CalEvent; onOpen: () => void }) {
  const { clash } = useApp();
  const past = e.end <= NOW;
  const next = e.id === "budget";
  const hot = clash === "open" && (e.id === "dana" || e.id === "dentist");
  const moved = clash === "moved" && e.id === "dana";
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.15 }}
      className={`flex h-[176px] w-[200px] shrink-0 flex-col items-stretch rounded-[12px] border bg-[#161922] p-3.5 text-left transition-[border-color,box-shadow,opacity] ${
        hot
          ? "border-[#ff6f7d]/80 shadow-[0_0_0_3px_rgba(255,111,125,0.12)]"
          : next
            ? "border-blue-soft/70 shadow-[0_0_0_3px_rgba(109,151,255,0.12)]"
            : moved
              ? "border-dashed border-white/25"
              : "border-white/[0.08] hover:border-white/20"
      } ${past ? "opacity-45" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] tabular-nums text-white/60">
          {moved ? (
            <>
              <span className="block text-white/40 line-through">{span(e)}</span>
              <span className="block font-semibold text-white">Tue, 3:30 – 4:15 PM</span>
            </>
          ) : (
            span(e)
          )}
        </span>
        <SourceIcon source={e.source} size="size-7" />
      </div>
      <p className="mt-auto text-[15px] font-semibold leading-tight">{e.title}</p>
      <p className="mt-1 flex items-center gap-1.5 text-[12px] text-white/65">
        <Icon.pin />
        <span className="truncate">{e.place}</span>
      </p>
      <p className="mt-0.5 line-clamp-1 text-[12px] text-white/45">{e.detail}</p>
      <div className="mt-2.5 flex h-7 items-end justify-between border-t border-white/[0.06] pt-2">
        {e.people.length ? <Faces names={e.people.slice(0, 3)} size="size-5" /> : <span className="text-[12px] text-white/40">No guests</span>}
        {moved && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold">Moved</span>}
      </div>
    </motion.button>
  );
}

function EventSheet({ e, onClose }: { e: CalEvent; onClose: () => void }) {
  useEffect(() => {
    const k = (ev: KeyboardEvent) => ev.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <>
      <motion.div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.16 } }} onClick={onClose} />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label={e.title}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col overflow-y-auto border-l border-white/[0.1] bg-[#10131b] p-6 shadow-[0_0_80px_rgba(0,0,0,0.6)]"
        initial={{ x: 40, opacity: 0 }}
        animate={{ x: 0, opacity: 1, transition: { duration: 0.28, ease } }}
        exit={{ x: 30, opacity: 0, transition: { duration: 0.2 } }}
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[13px] text-white/60">
            <SourceIcon source={e.source} size="size-7" />
            From {sourceName[e.source] ?? "your calendar"}
          </span>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full bg-white/[0.07] hover:bg-white/[0.14]" aria-label="Close">
            <Icon.close />
          </button>
        </div>
        <h2 className="mt-6 text-[28px] font-semibold leading-tight tracking-[-0.02em]">{e.title}</h2>
        <p className="mt-2 text-[15px] tabular-nums text-white/70">Monday, Nov 16, {span(e)}</p>

        <div className="mt-6 space-y-3 rounded-[18px] border border-white/[0.08] bg-white/[0.03] p-4">
          <p className="flex items-center gap-2 text-[15px]">
            <Icon.pin className="size-4" />
            {e.place}
          </p>
          {e.id === "budget" && (
            <p className="flex items-center gap-2 text-[14px] text-white/70">
              <Logo file="google-maps" tone="original" className="size-4" />
              12 min walk, leave by 2:18
            </p>
          )}
          <p className="text-[14px] text-white/60">{e.detail}</p>
        </div>

        {e.people.length > 0 && (
          <div className="mt-6">
            <p className="text-[13px] font-semibold text-white/55">With</p>
            <ul className="mt-2 space-y-2">
              {e.people.map((p) => (
                <li key={p} className="flex items-center gap-3 text-[15px]">
                  <Faces names={[p]} size="size-8" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        )}

        {e.notes && (
          <div className="mt-6">
            <p className="text-[13px] font-semibold text-white/55">What Pinpoint Knows</p>
            <ul className="mt-2 space-y-2">
              {e.notes.map((n) => (
                <li key={n} className="flex gap-3 rounded-[14px] bg-white/[0.04] p-3 text-[14px] leading-snug">
                  <SourceIcon source="pinpoint" size="size-6" />
                  {n}
                </li>
              ))}
            </ul>
          </div>
        )}
      </motion.aside>
    </>
  );
}

const opens: Partial<Record<View, string>> = { followups: "Open in Follow-Ups", recordings: "Open Recording", ask: "Ask About This" };

/** One line of the unified inbox. Pinpoint’s rewrite up top, the app’s original underneath. */
function InboxRow({ f }: { f: Feed }) {
  const { go } = useApp();
  const [open, setOpen] = useState(false);
  const action = f.go && opens[f.go];
  return (
    <li>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.025]">
        <SourceIcon source={f.raw.icon} size="size-8" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[14px] font-semibold">{f.title}</span>
            <span className="shrink-0 text-[12px] tabular-nums text-white/40">{f.time}</span>
          </span>
          <span className="block text-[13px] leading-snug text-white/65">{f.body}</span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0, transition: { duration: 0.16 } }} transition={{ duration: 0.22, ease }} className="overflow-hidden">
            <div className="mb-3 ml-[60px] mr-4 rounded-[10px] border border-white/[0.07] bg-white/[0.02] p-2.5 text-[12px] leading-snug text-white/50">
              <span className="block font-semibold text-white/70">
                {f.raw.from}
                {f.raw.subject && <span className="font-normal text-white/50">, {f.raw.subject}</span>}
              </span>
              <span className="block">{f.raw.body}</span>
              {action && (
                <button type="button" onClick={() => go(f.go!)} className="mt-2 font-medium text-blue-soft hover:text-white">
                  {action}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

/** The day as a horizontal rail that opens on what's next, with a jump back to the present. */
function ScheduleRail({ onOpen }: { onOpen: (e: CalEvent) => void }) {
  const rail = useRef<HTMLDivElement>(null);
  const nowMark = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState<"left" | "right" | null>(null);
  const nextIdx = today.findIndex((e) => e.end > NOW);

  const presentLeft = () => {
    const r = rail.current;
    const m = nowMark.current;
    return r && m ? m.offsetLeft - 40 : 0;
  };
  const jump = (smooth: boolean) => {
    const r = rail.current;
    if (!r) return;
    if (smooth) r.scrollTo({ left: presentLeft(), behavior: "smooth" });
    else {
      r.style.scrollBehavior = "auto";
      r.scrollLeft = presentLeft();
      r.style.scrollBehavior = "";
    }
  };
  // open on the next event, not the start of the day
  useLayoutEffect(() => {
    const r = rail.current;
    const m = nowMark.current;
    if (!r || !m) return;
    r.style.scrollBehavior = "auto";
    r.scrollLeft = m.offsetLeft - 40;
    r.style.scrollBehavior = "";
  }, []);

  const onScroll = () => {
    const r = rail.current;
    if (!r) return;
    const d = r.scrollLeft - presentLeft();
    setAway(d < -60 ? "right" : d > 60 ? "left" : null);
  };

  return (
    <Panel
      title="Schedule"
      aside={
        <span className="flex items-center gap-3">
          <AnimatePresence>
            {away && (
              <motion.button
                type="button"
                onClick={() => jump(true)}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1, transition: { duration: 0.18, ease } }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.14 } }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-1.5 rounded-full bg-blue/20 px-2.5 py-1 text-[12px] font-medium text-blue-soft hover:bg-blue/30"
              >
                <Icon.back className={`size-3.5 ${away === "right" ? "rotate-180" : ""}`} />
                Jump to Present
              </motion.button>
            )}
          </AnimatePresence>
          <span className="hidden text-[12px] tabular-nums text-white/45 sm:inline">7 events, 4 calendars</span>
        </span>
      }
    >
      <div
        ref={rail}
        onScroll={onScroll}
        className="rail overflow-x-auto px-4 py-4"
        style={{ maskImage: "linear-gradient(90deg, transparent, #000 6px, #000 calc(100% - 40px), transparent)" }}
      >
        <div className="flex items-stretch gap-3">
          {today.map((e, i) => (
            <div key={e.id} className="flex items-stretch gap-3">
              {i === nextIdx && (
                <div ref={nowMark} className="flex w-10 shrink-0 flex-col items-center" aria-label="Now, 2:06 PM">
                  <span className="rounded-full bg-blue-soft px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-bg">2:06</span>
                  <span className="mt-1 w-0.5 flex-1 rounded-full bg-blue-soft/70" />
                </div>
              )}
              <EventCard e={e} onOpen={() => onOpen(e)} />
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

const minutes = (len: string) => (/(\d+) min/.exec(len) ? Number(/(\d+) min/.exec(len)![1]) : 1);

function Stat({ label, value, meta, onClick }: { label: string; value: number | string; meta: string; onClick?: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      className="rounded-[14px] border border-white/[0.07] bg-[#101219] p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition-colors hover:border-white/15"
    >
      <span className="block text-[13px] text-white/55">{label}</span>
      <span className="mt-1.5 block text-[26px] font-semibold leading-none tabular-nums tracking-[-0.02em]">{value}</span>
      <span className="mt-2 block truncate text-[12px] text-white/40">{meta}</span>
    </motion.button>
  );
}

export function TodayView() {
  const [open, setOpen] = useState<CalEvent | null>(null);
  const { followups, recordings, clash, go } = useApp();
  const owed = followups.filter((f) => f.who === "you" && !f.done);
  const theirs = followups.filter((f) => f.who === "them" && !f.done);
  const left = today.filter((e) => e.end > NOW && !(clash === "moved" && e.id === "dana")).length;
  const heard = recordings.filter((r) => r.when.startsWith("Today"));
  const mins = heard.reduce((n, r) => n + minutes(r.length), 0);
  const dueToday = owed.filter((f) => f.due === "Today" || f.due.startsWith("Before")).length;
  const nextTheirs = theirs.find((f) => f.due !== "No date");

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-5 sm:px-6 lg:py-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Meetings Left" value={left} meta="Next at 2:30 PM, Hudson 204" onClick={() => document.getElementById("schedule")?.scrollIntoView({ behavior: "smooth", block: "center" })} />
        <Stat label="Waiting on You" value={owed.length} meta={dueToday ? `${dueToday} due today` : "Nothing due today"} onClick={() => go("followups")} />
        <Stat label="Waiting on Others" value={theirs.length} meta={nextTheirs ? `Next due ${nextTheirs.due}` : "No dates set"} onClick={() => go("followups")} />
        <Stat label="Heard Today" value={heard.length} meta={`${Math.floor(mins / 60)}h ${mins % 60}m of conversation`} onClick={() => go("recordings")} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <NextUp />
            <Clash />
          </div>

          <div id="schedule">
            <ScheduleRail onOpen={setOpen} />
          </div>

          <Panel title="Waiting on You" aside={<button type="button" onClick={() => go("followups")} className="text-[13px] font-medium text-blue-soft hover:text-white">See All</button>}>
            <ul className="divide-y divide-white/[0.06] px-4">
              <AnimatePresence initial={false}>
                {owed.slice(0, 4).map((f) => (
                  <Row key={f.id} f={f} />
                ))}
              </AnimatePresence>
              {owed.length === 0 && <li className="py-4 text-[14px] text-white/55">All caught up.</li>}
            </ul>
          </Panel>
        </div>

        <Panel title="Inbox" aside={<span className="text-[12px] tabular-nums text-white/45">{feed.length} new</span>} className="h-fit overflow-hidden">
          <ul className="divide-y divide-white/[0.06]">
            {feed.map((f) => (
              <InboxRow key={f.id} f={f} />
            ))}
          </ul>
        </Panel>
      </div>

      <AnimatePresence>{open && <EventSheet e={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  );
}
