"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/landing/brands";
import { useActions } from "./actions";
import { NOW, span, today, type CalEvent, type Feed, type FollowUp, type Recording } from "./data";
import { D } from "./dates";
import { agenda, ago, clock, dur, inbox, leaveAt, nextDay, upNext } from "./derive";
import { PersonLink } from "./people";
import { useApp, type View } from "./store";
import { Row } from "./views";
import { Avatar, Button, Faces, Icon, Num, Panel, Sheet, SourceIcon, ease, easeInOut } from "./ui";

type Day = "today" | "next";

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
      <rect width="300" height="120" fill="#1b1c20" />
      <path d="M0 40H300M0 88H300M80 0V120M196 0V120" stroke="#26272c" strokeWidth="10" />
      <rect x="94" y="52" width="88" height="26" rx="4" fill="#1f2a24" />
      <path d="M36 100 C 70 100, 80 66, 128 66 S 196 34, 250 30" fill="none" stroke="#33353c" strokeWidth="6" strokeLinecap="round" />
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

/** What you're in, or what's coming, with the route when there's somewhere to walk to. */
function NextUp() {
  const { routing, now, clash, rules, set } = useApp();
  const { startRoute } = useActions();
  const { cur, next } = upNext(now, clash);
  const e = cur ?? next;
  if (!e)
    return (
      <Panel i={1} title="Next Up" className="flex flex-col">
        <p className="grid flex-1 place-items-center p-10 text-[14px] text-white/55">Nothing else on your calendar today.</p>
      </Panel>
    );
  const walk = !cur && !!e.walk;
  const late = walk && now >= leaveAt(e);
  return (
    <Panel
      i={1}
      className="relative flex flex-col overflow-hidden"
      title={cur ? "Happening Now" : "Next Up"}
      aside={<span className="text-[13px] tabular-nums text-white/60">{cur ? `ends in ${dur(e.end - now)}` : `in ${dur(e.start - now)}`}</span>}
    >
      <div className="flex items-start justify-between gap-3 p-4">
        <div>
          <p className="text-[18px] font-semibold leading-tight">{e.title}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] tabular-nums text-white/60">
            <Icon.pin />
            {e.place}, {span(e)}
          </p>
        </div>
        <SourceIcon source={e.source} size="size-8" />
      </div>
      {walk ? (
        <>
          <MiniMap live={routing} />
          <div className="flex items-center gap-3 px-4 py-3">
            <SourceIcon source="google-maps" size="size-8" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className={`text-[14px] font-semibold tabular-nums ${late && !routing ? "text-alert" : ""}`}>{routing ? "On your way" : late ? "Leave now" : `Leave by ${clock(leaveAt(e))}`}</p>
              <p className="text-[13px] tabular-nums text-white/60">{routing ? `Arriving at ${clock(e.start)}, right on time` : `${e.walk} min walk to ${e.place}`}</p>
            </div>
            <Button kind={routing ? "ghost" : "blue"} onClick={() => (routing ? set({ routing: false }) : startRoute(e))}>
              {routing ? "End" : "Start Route"}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col gap-2 px-4 pb-4">
          <p className="text-[13px] text-white/60">{e.detail}</p>
          {e.medical && rules.medical && (
            <p className="flex items-center gap-2 text-[13px] text-white/75">
              <Icon.pause className="size-3.5 text-white/60" />
              Your pin pauses for this appointment
            </p>
          )}
          {(e.notes ?? []).slice(0, 2).map((n) => (
            <p key={n} className="flex gap-2.5 rounded-[10px] bg-raised p-2.5 text-[13px] leading-snug">
              <SourceIcon source="pinpoint" size="size-5" />
              {n}
            </p>
          ))}
          {e.people.length > 0 && (
            <div className="mt-auto pt-1">
              <Faces names={e.people} size="size-6" />
            </div>
          )}
        </div>
      )}
      {cur && (
        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/[0.06]" aria-hidden>
          <motion.span className="block h-full rounded-r-full bg-blue-soft" initial={{ width: 0 }} animate={{ width: `${Math.min(100, ((now - e.start) / (e.end - e.start)) * 100)}%` }} transition={{ duration: 0.8, ease }} />
        </span>
      )}
    </Panel>
  );
}

function Clash({ onSee }: { onSee: () => void }) {
  const { clash, set, now } = useApp();
  const { moveClash, keepClash } = useActions();
  const late = now >= today[4].start; // too late to move it once it has started
  return (
    <Panel
      i={2}
      className="flex flex-col"
      title="Conflict"
      aside={
        clash === "open" && late ? (
          <span className="text-[13px] font-medium tabular-nums text-white/45">3:30 PM</span>
        ) : clash === "open" ? (
          <span className="flex items-center gap-2 text-[13px] tabular-nums text-white/60">
            <span className="relative grid size-1.5 place-items-center">
              <span className="pulse-ring absolute size-1.5 rounded-full bg-alert" />
              <span className="size-1.5 rounded-full bg-alert" />
            </span>
            Overlap at 3:30
          </span>
        ) : (
          <span className="text-[13px] font-medium text-[#7fe3a4]">Resolved</span>
        )
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {clash === "open" && late ? (
          <motion.div key="late" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-1 flex-col p-4">
            <p className="text-[18px] font-semibold leading-tight">Dana overlapped the dentist</p>
            <p className="mt-2 text-[13px] leading-relaxed text-white/65">This one started before it was settled. Dana is also free {D.tue.long} at 3:30 if you need to pick it back up.</p>
          </motion.div>
        ) : clash === "open" ? (
          <motion.div key="open" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="flex flex-1 flex-col p-4">
            <p className="text-[18px] font-semibold leading-tight">Dana overlaps the dentist</p>
            <div className="mt-3 space-y-2">
              {[today[4], today[5]].map((e) => (
                <div key={e.id} className="flex items-center gap-3 rounded-[10px] bg-raised px-3 py-2">
                  <SourceIcon source={e.source} size="size-8" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="text-[14px] font-semibold">{e.title}</p>
                    <p className="text-[12px] tabular-nums text-white/55">{span(e)}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-white/65">You and Dana are both free {D.tue.long} at 3:30.</p>
            <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
              <Button onClick={moveClash}>Move to {D.tue.short}</Button>
              <Button kind="ghost" onClick={keepClash}>
                Keep Both
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="done" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease } }} className="flex flex-1 flex-col p-4">
            <p className="text-[18px] font-semibold leading-tight">{clash === "moved" ? `1:1 with Dana is ${D.tue.long}` : "Keeping both"}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-white/65">
              {clash === "moved"
                ? `Dana accepted the new time, ${D.tue.long} at 3:30. Your afternoon is clear after the budget review.`
                : "You’ll get a nudge at 3:40 to wrap up with Dana and head to Dr. Lee’s at 210 Main St."}
            </p>
            <div className="mt-auto flex gap-2 pt-4">
              {clash === "moved" && <Button onClick={onSee}>See {D.tue.long}</Button>}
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

function EventCard({ e, day, onOpen, i }: { e: CalEvent; day: Day; onOpen: () => void; i: number }) {
  const { clash, now, rules } = useApp();
  const here = day === "today";
  const past = here && e.end <= now;
  const live = here && e.start <= now && now < e.end;
  const next = here && e.id === upNext(now, clash).next?.id;
  const hot = here && clash === "open" && (e.id === "dana" || e.id === "dentist") && now < today[4].start;
  const moved = here && clash === "moved" && e.id === "dana";
  const landed = e.id === "t-dana";
  const quiet = e.medical && rules.medical;
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: past ? 0.45 : 1, y: 0, transition: { duration: 0.3, ease, delay: 0.12 + Math.min(i, 8) * 0.03 } }}
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -2, transition: { duration: 0.15 } }}
      className={`flex h-[176px] w-[200px] shrink-0 flex-col items-stretch rounded-[12px] p-3.5 text-left transition-colors ${
        moved ? "border border-dashed border-white/20" : next || live || landed ? "bg-lift" : "bg-raised hover:bg-[#202126]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] tabular-nums text-white/60">
          {moved ? (
            <>
              <span className="block text-white/40 line-through">{span(e)}</span>
              <span className="block font-semibold text-white">{D.tue.short}, 3:30 – 4:15 PM</span>
            </>
          ) : (
            <span className="flex items-center gap-1.5">
              {hot && <span className="size-1.5 shrink-0 rounded-full bg-alert" aria-label="Overlaps another event" />}
              {span(e)}
            </span>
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
      <div className="mt-2.5 flex h-7 items-end justify-between pt-2">
        {quiet ? (
          <span className="flex items-center gap-1.5 text-[12px] text-white/60">
            <Icon.pause className="size-3" />
            Pin pauses here
          </span>
        ) : e.people.length ? (
          <Faces names={e.people.slice(0, 3)} size="size-5" />
        ) : (
          <span className="text-[12px] text-white/40">No guests</span>
        )}
        {moved && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold">Moved</span>}
        {landed && <span className="rounded-full bg-blue/25 px-2 py-0.5 text-[11px] font-semibold text-blue-soft">Moved Here</span>}
        {live && <span className="rounded-full bg-blue/25 px-2 py-0.5 text-[11px] font-semibold text-blue-soft">Now</span>}
        {next && !live && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/80">Next</span>}
      </div>
    </motion.button>
  );
}

function EventSheet({ e, day, onClose }: { e: CalEvent; day: Day; onClose: () => void }) {
  const { rules, go } = useApp();
  return (
    <Sheet
      label={e.title}
      onClose={onClose}
      head={
        <>
          <SourceIcon source={e.source} size="size-7" />
          From {sourceName[e.source] ?? "your calendar"}
        </>
      }
    >
      <h2 className="mt-6 text-[28px] font-semibold leading-tight tracking-[-0.02em]">{e.title}</h2>
      <p className="mt-2 text-[15px] tabular-nums text-white/70">
        {day === "today" ? D.today.title : D.tue.title}, {span(e)}
      </p>

      <div className="mt-6 space-y-3 rounded-[14px] bg-raised p-4">
        <p className="flex items-center gap-2 text-[15px]">
          <Icon.pin className="size-4" />
          {e.place}
        </p>
        {e.walk && day === "today" && (
          <p className="flex items-center gap-2 text-[14px] tabular-nums text-white/70">
            <Logo file="google-maps" tone="original" className="size-4" />
            {e.walk} min walk, leave by {clock(leaveAt(e))}
          </p>
        )}
        <p className="text-[14px] text-white/60">{e.detail}</p>
      </div>

      {e.medical && (
        <div className="mt-4 flex items-start gap-3 rounded-[14px] bg-raised p-4">
          <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-white/10">
            <Icon.pause className="size-3.5" />
          </span>
          <div className="min-w-0 flex-1 text-[14px] leading-snug">
            <p className="font-semibold">{rules.medical ? "Your pin pauses here" : "Your pin keeps listening here"}</p>
            <p className="mt-0.5 text-white/60">{rules.medical ? "Nothing is recorded during this appointment." : "The rule for medical offices is turned off."}</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                go("settings");
              }}
              className="mt-2 text-[13px] font-medium text-blue-soft hover:text-white"
            >
              Change in Your Rules
            </button>
          </div>
        </div>
      )}

      {e.people.length > 0 && (
        <div className="mt-6">
          <p className="text-[13px] font-semibold text-white/55">With</p>
          <ul className="mt-2 space-y-1">
            {e.people.map((p) => (
              <li key={p}>
                <PersonLink name={p} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 px-2 py-1.5 text-[15px] hover:bg-white/[0.05]">
                  <Avatar name={p} size="size-8" />
                  {p}
                </PersonLink>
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
              <li key={n} className="flex gap-3 rounded-[12px] bg-white/[0.04] p-3 text-[14px] leading-snug">
                <SourceIcon source="pinpoint" size="size-6" />
                {n}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Sheet>
  );
}

const opens: Partial<Record<View, string>> = { followups: "Open in Follow-Ups", recordings: "Open Recording", ask: "Ask About This" };

/** One line of the unified inbox. Pinpoint’s rewrite up top, the app’s original underneath. */
function InboxRow({ f }: { f: Feed }) {
  const { go, now } = useApp();
  const [open, setOpen] = useState(false);
  const action = f.go && opens[f.go];
  return (
    <motion.li
      layout
      initial={{ opacity: 0, height: 0, backgroundColor: "rgba(46,107,255,0.22)" }}
      animate={{ opacity: 1, height: "auto", backgroundColor: "rgba(46,107,255,0)", transition: { duration: 0.3, ease, backgroundColor: { duration: 2.2, delay: 0.4 } } }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.3, ease } }}
      className="overflow-hidden border-b border-white/[0.06] last:border-b-0"
    >
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]">
        <SourceIcon source={f.raw.icon} size="size-8" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[14px] font-semibold">{f.title}</span>
            <span className="shrink-0 text-[12px] tabular-nums text-white/40">{ago(f.ago + (now - NOW) * 60)}</span>
          </span>
          <span className="block text-[13px] leading-snug text-white/65">{f.body}</span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0, transition: { duration: 0.16 } }} transition={{ duration: 0.22, ease }} className="overflow-hidden">
            <div className="mb-3 ml-[60px] mr-4 rounded-[10px] bg-raised p-2.5 text-[12px] leading-snug text-white/50">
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
    </motion.li>
  );
}

/** The day as a horizontal rail that opens on what's next, with a jump back to the present. */
function ScheduleRail({ day, setDay, onOpen }: { day: Day; setDay: (d: Day) => void; onOpen: (e: CalEvent) => void }) {
  const { now, clash } = useApp();
  const rail = useRef<HTMLDivElement>(null);
  const nowMark = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState<"left" | "right" | null>(null);
  const list = day === "today" ? today : nextDay(clash);
  const first = today.findIndex((e) => e.end > now);
  const nextIdx = day === "today" ? (first < 0 ? today.length : first) : -1;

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
  // open on the present (or the start of tomorrow), not the start of the day
  useLayoutEffect(() => {
    const r = rail.current;
    if (!r) return;
    r.style.scrollBehavior = "auto";
    r.scrollLeft = nowMark.current ? nowMark.current.offsetLeft - 40 : 0;
    r.style.scrollBehavior = "";
  }, [day]);

  const onScroll = () => {
    const r = rail.current;
    if (!r || day !== "today") return;
    const d = r.scrollLeft - presentLeft();
    setAway(d < -60 ? "right" : d > 60 ? "left" : null);
  };
  const mark = (
    <div ref={nowMark} className="flex w-10 shrink-0 flex-col items-center" aria-label={`Now, ${clock(now)}`}>
      <span className="rounded-full bg-blue-soft px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-black">{clock(now)}</span>
      <span className="mt-1 w-0.5 flex-1 rounded-full bg-blue-soft/70" />
    </div>
  );

  return (
    <Panel
      i={3}
      title="Schedule"
      aside={
        <span className="flex items-center gap-2">
          <AnimatePresence>
            {away && day === "today" && (
              <motion.button
                type="button"
                onClick={() => jump(true)}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1, transition: { duration: 0.18, ease } }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.14 } }}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-1.5 rounded-full bg-white/[0.08] px-2.5 py-1 text-[12px] font-medium text-white/80 hover:bg-white/[0.14]"
              >
                <Icon.back className={`size-3.5 ${away === "right" ? "rotate-180" : ""}`} />
                Jump to Present
              </motion.button>
            )}
          </AnimatePresence>
          <LayoutGroup id="day">
            <span role="tablist" aria-label="Day" className="flex gap-0.5 rounded-[9px] bg-raised p-0.5">
              {(
                [
                  ["today", "Today"],
                  ["next", D.tue.short],
                ] as [Day, string][]
              ).map(([id, name]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={day === id}
                  onClick={() => {
                    setAway(null);
                    setDay(id);
                  }}
                  className={`relative rounded-[7px] px-2.5 py-1 text-[12px] font-medium transition-colors ${day === id ? "text-white" : "text-white/50 hover:text-white"}`}
                >
                  {day === id && <motion.span layoutId="day-on" className="absolute inset-0 rounded-[7px] bg-white/[0.12]" transition={{ duration: 0.25, ease: easeInOut }} />}
                  <span className="relative">{name}</span>
                </button>
              ))}
            </span>
          </LayoutGroup>
        </span>
      }
    >
      <div
        ref={rail}
        onScroll={onScroll}
        className="rail overflow-x-auto px-4 py-4"
        style={{ maskImage: "linear-gradient(90deg, transparent, #000 6px, #000 calc(100% - 40px), transparent)" }}
      >
        <motion.div key={day} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.25 } }} className="flex items-stretch gap-3">
          {list.map((e, i) => (
            <div key={e.id} className="flex items-stretch gap-3">
              {i === nextIdx && mark}
              <EventCard e={e} day={day} i={i} onOpen={() => onOpen(e)} />
            </div>
          ))}
          {nextIdx === list.length && mark}
        </motion.div>
      </div>
    </Panel>
  );
}

const minutes = (len: string) => (/(\d+) min/.exec(len) ? Number(/(\d+) min/.exec(len)![1]) : 1);

/** One headline number, with a small picture of what's behind it. */
function Stat({ label, value, meta, onClick, children }: { label: string; value: number; meta: string; onClick?: () => void; children?: ReactNode }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      className="group bg-[linear-gradient(180deg,#191a1e,#131417)] p-4 text-left transition-[filter] hover:brightness-125 sm:p-5"
    >
      <span className="flex items-center justify-between text-[13px] font-medium text-white/60">
        {label}
        <Icon.back className="size-3.5 rotate-180 text-white/0 transition-colors group-hover:text-white/50" />
      </span>
      <span className="mt-3 flex items-end justify-between gap-3">
        <span className="text-[38px] font-semibold leading-[0.9] tabular-nums tracking-[-0.04em]">
          <Num value={value} />
        </span>
        <span className="flex h-8 items-end" aria-hidden>
          {children}
        </span>
      </span>
      <span className="mt-3 block truncate text-[13px] tabular-nums text-white/65">{meta}</span>
    </motion.button>
  );
}

const grow = (i: number) => ({ initial: { scaleY: 0, opacity: 0 }, animate: { scaleY: 1, opacity: 1, transition: { duration: 0.4, ease, delay: 0.25 + i * 0.04 } } });

/** The day as bars: one per meeting, as tall as it is long. Done ones fade; what's on or next is blue. */
function DayBars() {
  const { now, clash } = useApp();
  const list = agenda(clash);
  const nextId = upNext(now, clash).next?.id;
  return (
    <span className="flex items-end gap-1">
      {list.map((e, i) => {
        const on = (e.start <= now && now < e.end) || e.id === nextId;
        return (
          <motion.span
            key={e.id}
            {...grow(i)}
            style={{ originY: 1, height: Math.min(32, 8 + Math.round((e.end - e.start) * 22)) }}
            className={`w-1.5 rounded-full transition-colors duration-500 ${e.end <= now ? "bg-white/15" : on ? "bg-blue-soft" : "bg-white/50"}`}
          />
        );
      })}
    </span>
  );
}

/** Where each open follow-up came from, or who it's with. They pop out as you finish them. */
function Tiles({ items, faces = false }: { items: FollowUp[]; faces?: boolean }) {
  return (
    <span className="flex items-center pb-0.5">
      <AnimatePresence initial={false} mode="popLayout">
        {items.slice(0, 4).map((f, i) => (
          <motion.span
            key={f.id}
            layout
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: 0.3, ease } }}
            exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.2 } }}
            style={{ zIndex: 4 - i }}
            className={`-ml-1.5 first:ml-0 ${faces && f.person ? "rounded-full" : "rounded-[9px]"} shadow-[0_0_0_2px_#16171b]`}
          >
            {faces && f.person ? <Avatar name={f.person} size="size-7" /> : <SourceIcon source={f.source} size="size-7" />}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}

/** Today's conversations as little waveforms, longer ones wider. */
function Waves({ recs }: { recs: Recording[] }) {
  return (
    <span className="flex h-8 items-center gap-2">
      {[...recs].reverse().slice(-3).map((r, g) => (
        <span key={r.id} className="flex items-center gap-[2px]">
          {Array.from({ length: Math.max(3, Math.min(9, Math.round(minutes(r.length) / 6))) }, (_, i) => (
            <motion.span
              key={i}
              {...grow(g * 4 + i)}
              style={{ height: 6 + Math.round(Math.abs(Math.sin((i + 1) * 1.9 + r.title.length)) * 22) }}
              className="w-[3px] rounded-full bg-white/45"
            />
          ))}
        </span>
      ))}
    </span>
  );
}

export function TodayView() {
  const [open, setOpen] = useState<CalEvent | null>(null);
  const [day, setDay] = useState<Day>("today");
  const app = useApp();
  const { followups, recordings, clash, now, go } = app;
  const owed = followups.filter((f) => f.who === "you" && !f.done);
  const theirs = followups.filter((f) => f.who === "them" && !f.done);
  const left = agenda(clash).filter((e) => e.end > now);
  const { cur, next } = upNext(now, clash);
  const heard = recordings.filter((r) => r.when.startsWith("Today"));
  const mins = heard.reduce((n, r) => n + minutes(r.length), 0);
  const dueToday = owed.filter((f) => f.due === "Today" || f.due.startsWith("Before")).length;
  const nextTheirs = theirs.find((f) => f.due !== "No date");
  const mail = inbox(app);
  const seeSchedule = (d: Day) => {
    setDay(d);
    document.getElementById("schedule")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-5 sm:px-6 lg:py-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease } }} className="grid grid-cols-2 gap-px overflow-hidden rounded-[16px] border border-white/[0.06] bg-white/[0.06] lg:grid-cols-4">
        <Stat
          label="Meetings Left"
          value={left.length}
          meta={next ? `Next at ${clock(next.start)}, ${next.place}` : cur ? `In ${cur.title} now` : "Done for today"}
          onClick={() => seeSchedule("today")}
        >
          <DayBars />
        </Stat>
        <Stat label="Waiting on You" value={owed.length} meta={dueToday ? `${dueToday} due today` : "Nothing due today"} onClick={() => go("followups")}>
          <Tiles items={owed} />
        </Stat>
        <Stat label="Waiting on Others" value={theirs.length} meta={nextTheirs ? `Next due ${nextTheirs.due}` : "No dates set"} onClick={() => go("followups")}>
          <Tiles items={theirs} faces />
        </Stat>
        <Stat label="Heard Today" value={heard.length} meta={`${Math.floor(mins / 60)}h ${mins % 60}m of conversation`} onClick={() => go("recordings")}>
          <Waves recs={heard} />
        </Stat>
      </motion.div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <NextUp />
            <Clash onSee={() => seeSchedule("next")} />
          </div>

          <div id="schedule">
            <ScheduleRail day={day} setDay={setDay} onOpen={setOpen} />
          </div>

          <Panel i={4} title="Waiting on You" aside={<button type="button" onClick={() => go("followups")} className="text-[13px] font-medium text-blue-soft hover:text-white">See All</button>}>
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

        <Panel i={2} title="Inbox" aside={<span className="text-[12px] tabular-nums text-white/45">{mail.length ? `${mail.length} new` : "Clear"}</span>} className="h-fit overflow-hidden">
          <ul>
            <AnimatePresence initial={false}>
              {mail.map((f) => (
                <InboxRow key={f.id} f={f} />
              ))}
            </AnimatePresence>
            {mail.length === 0 && <li className="px-4 py-6 text-center text-[14px] text-white/50">Nothing needs you right now.</li>}
          </ul>
        </Panel>
      </div>

      <AnimatePresence>{open && <EventSheet e={open} day={day} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  );
}
