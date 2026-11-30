"use client";

import { AnimatePresence, LayoutGroup, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo, type BrandFile } from "./brands";
import { Mark } from "./mark";

const ease = [0.23, 1, 0.32, 1] as const;
const easeInOut = [0.77, 0, 0.175, 1] as const;

/**
 * Plays a one-time sequence once the element is on screen: `step` counts up
 * through the given timestamps (ms). Never loops; reduced motion jumps to the end.
 */
function useScript<T extends HTMLElement>(times: number[]) {
  const ref = useRef<T>(null);
  const inView = useInView(ref, { once: true, amount: 0.45 });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return;
    const ids = times.map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => ids.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce]);
  return { ref, step: reduce ? times.length : step, started: inView };
}

/* ---------- shared pieces ---------- */

function AppIcon({ file, size = "size-9" }: { file: BrandFile; size?: string }) {
  return (
    <span className={`grid ${size} shrink-0 place-items-center rounded-[9px] bg-[linear-gradient(180deg,#2a2f3d,#1a1d27)] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_0_0_1px_rgba(255,255,255,0.08)]`}>
      <Logo file={file} tone="original" className={`size-[62%] ${file === "openai" ? "invert" : ""}`} />
    </span>
  );
}

function PinIcon({ size = "size-9" }: { size?: string }) {
  return (
    <span className={`grid ${size} shrink-0 place-items-center rounded-[9px] bg-bg shadow-[0_0_0_1px_rgba(255,255,255,0.14)]`}>
      <Mark className="size-[55%] text-white" />
    </span>
  );
}

/** An iOS-style glass notification, for overlaying on the cards. */
function Note({ title, body, time = "now", icon, accent, children }: { title: string; body: ReactNode; time?: string; icon?: ReactNode; accent?: boolean; children?: ReactNode }) {
  return (
    <div
      className={`demo w-[340px] max-w-[calc(100vw-2.5rem)] rounded-[22px] border bg-[rgba(34,38,52,0.78)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_24px_60px_-12px_rgba(0,0,0,0.85)] backdrop-blur-2xl backdrop-saturate-150 ${
        accent ? "border-blue-soft/45" : "border-white/[0.14]"
      }`}
    >
      <div className="flex items-start gap-3">
        {icon ?? <PinIcon />}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="truncate text-[15px] font-semibold text-white">{title}</p>
            <span className="shrink-0 text-[12px] text-white/55">{time}</span>
          </div>
          <p className="text-[14px] leading-snug text-white/85">{body}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

const card =
  "demo relative rounded-[26px] border border-white/[0.09] bg-[#14161c]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_2px_4px_rgba(0,0,0,0.3),0_50px_100px_-30px_rgba(0,0,0,0.9)] backdrop-blur";

const pop = {
  initial: { opacity: 0, scale: 0.95, y: -8 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.35, ease } },
  exit: { opacity: 0, scale: 0.97, transition: { duration: 0.22, ease } },
};

export function Heading({ id, title, sub, align }: { id: string; title: string; sub: string; align: "left" | "right" | "center" }) {
  const reduce = useReducedMotion();
  const a = { left: "text-left", right: "text-left lg:text-right", center: "text-center" }[align];
  const subA = { left: "", right: "lg:ml-auto", center: "mx-auto" }[align];
  return (
    <motion.div
      className={`relative z-10 ${a}`}
      initial={reduce ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.8, ease }}
    >
      <h2 id={id} className="display text-[clamp(2.4rem,5.4vw,5rem)] lg:whitespace-nowrap">
        {title}
      </h2>
      <p className={`mt-4 max-w-[38rem] font-pixel text-[15px] leading-relaxed text-white/85 sm:text-[17px] lg:max-w-none lg:whitespace-nowrap ${subA}`}>{sub}</p>
    </motion.div>
  );
}

/* ---------- 1. always know where to be ---------- */

const DAY_START = 12;
const DAY_END = 17.25;
const pct = (h: number) => ((h - DAY_START) / (DAY_END - DAY_START)) * 100;

type Block = { title: string; where: string; from: number; to: number; tone: string; clash?: boolean };
const lanes: { name: string; file: BrandFile | null; blocks: Block[] }[] = [
  {
    name: "Google",
    file: "google-calendar",
    blocks: [
      { title: "Lunch with Sam", where: "Corner Café", from: 12, to: 13, tone: "bg-[#34a853]/20 border-[#34a853]/60" },
      { title: "Budget Review", where: "Hudson 204", from: 14.5, to: 15.25, tone: "bg-[#34a853]/20 border-[#34a853]/60" },
    ],
  },
  {
    name: "Outlook",
    file: "microsoft-outlook",
    blocks: [{ title: "Design Review", where: "Studio 3", from: 13, to: 14, tone: "bg-[#0a64d8]/25 border-[#2f7cf5]/70" }],
  },
  {
    name: "Teams",
    file: "microsoft-teams",
    blocks: [{ title: "1:1 with Dana", where: "Teams call", from: 15.5, to: 16.25, tone: "bg-[#5b5fc7]/25 border-[#7b7fe0]/70", clash: true }],
  },
  {
    name: "Personal",
    file: null,
    blocks: [{ title: "Dentist", where: "Dr. Lee, Main St", from: 15.75, to: 16.75, tone: "bg-white/[0.07] border-white/25", clash: true }],
  },
];

function ScheduleDemo() {
  // 1 clock moves to 2:18, 2 leave alert, 3 clash spotted, 4 clash alert, 5 tap Move, 6 Dana moves, 7 confirmed
  const { ref, step } = useScript<HTMLDivElement>([700, 1500, 3600, 4300, 6200, 6700, 7500]);
  const now = step >= 1 ? 14 + 18 / 60 : 13 + 52 / 60;
  const clash = step >= 3 && step < 6;
  const moved = step >= 6;

  return (
    <div ref={ref} className="relative pb-24 lg:pb-16">
      <div className={`${card} p-5 sm:p-7`}>
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-2xl font-medium tracking-[-0.02em]">Today,</span>
            <span className="text-[15px] text-white/60">Monday, November 16</span>
          </p>
          <span className="hidden text-[13px] text-white/45 sm:inline">4 calendars</span>
        </div>

        {/* time runs left to right; one row per calendar */}
        <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" style={{ maskImage: "linear-gradient(90deg, #000 92%, transparent)" }}>
          <div className="relative min-w-[760px] pt-3">
            <div className="ml-[148px] relative h-6">
              {[12, 13, 14, 15, 16, 17].map((h) => (
                <span key={h} className="absolute -translate-x-1/2 text-[12px] tabular-nums text-white/45" style={{ left: `${pct(h)}%` }}>
                  {h > 12 ? h - 12 : 12} PM
                </span>
              ))}
            </div>
            <div className="relative">
              {lanes.map((lane) => (
                <div key={lane.name} className="flex items-center gap-3 border-t border-white/[0.05] py-2">
                  <span className="flex w-[136px] shrink-0 items-center gap-2.5 text-[14px] text-white/70">
                    {lane.file ? (
                      <AppIcon file={lane.file} size="size-7" />
                    ) : (
                      <span className="grid size-7 place-items-center rounded-[9px] bg-white/10 text-[12px]">P</span>
                    )}
                    {lane.name}
                  </span>
                  <div className="relative h-[52px] flex-1">
                    {[13, 14, 15, 16, 17].map((h) => (
                      <span key={h} aria-hidden className="absolute inset-y-0 w-px bg-white/[0.05]" style={{ left: `${pct(h)}%` }} />
                    ))}
                    {lane.blocks.map((b) => {
                      const isDana = b.title === "1:1 with Dana";
                      const hot = clash && b.clash;
                      return (
                        <motion.div
                          key={b.title}
                          initial={false}
                          animate={isDana && moved ? { opacity: 0, y: 14, scale: 0.96 } : { opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.45, ease: easeInOut }}
                          className={`absolute inset-y-0 flex items-center overflow-hidden rounded-[10px] border px-3 transition-[border-color,box-shadow] duration-300 ${b.tone} ${
                            hot ? "!border-[#ff6f7d] shadow-[0_0_0_3px_rgba(255,111,125,0.25)]" : ""
                          }`}
                          style={{ left: `${pct(b.from)}%`, width: `calc(${pct(b.to) - pct(b.from)}% - 4px)` }}
                        >
                          <div className="min-w-0 leading-tight">
                            <p className="truncate text-[14px] font-medium">{b.title}</p>
                            <p className="truncate text-[12px] text-white/60">{b.where}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                    {lane.name === "Teams" && (
                      <AnimatePresence>
                        {moved && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1, transition: { duration: 0.3, delay: 0.25 } }}
                            className="absolute inset-y-0 flex items-center rounded-[10px] border border-dashed border-white/25 px-3 text-[12px] leading-tight text-white/60"
                            style={{ left: `${pct(15.5)}%`, width: `calc(${pct(16.25) - pct(15.5)}% - 4px)` }}
                          >
                            Moved to Tue
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                  </div>
                </div>
              ))}
              {/* now line */}
              <div className="pointer-events-none absolute inset-y-0 left-[148px] right-0">
                <motion.div
                  className="absolute -top-1 bottom-0 z-10 w-0.5 bg-blue-soft"
                  initial={false}
                  animate={{ left: `${pct(now)}%` }}
                  transition={{ duration: 0.9, ease: easeInOut }}
                >
                  <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-blue-soft px-2 py-0.5 text-[12px] tabular-nums text-bg">
                    {step >= 1 ? "2:18 PM" : "1:52 PM"}
                  </span>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* alerts hang off the card's bottom edge, under the events they're about */}
      <div className="pointer-events-none absolute bottom-0 left-2 z-20 sm:left-6 lg:left-[30%]">
        <AnimatePresence>
          {step >= 2 && step < 4 && (
            <motion.div key="leave" {...pop}>
              <Note accent title="Leave by 2:18" body="Budget review moved to Hudson 204, a 12 min walk. You’ll arrive at 2:30 on the dot." />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="pointer-events-none absolute bottom-0 right-2 z-20 sm:right-6 lg:right-[4%]">
        <AnimatePresence>
          {step >= 4 && step < 7 && (
            <motion.div key="clash" {...pop}>
              <Note title="Clash at 3:30" body="Your 1:1 with Dana overlaps the dentist. Move it to Tuesday at 3:30? You’re both free.">
                <div className="mt-3 grid grid-cols-2 gap-2 pl-12">
                  <motion.span
                    animate={step === 5 ? { scale: 0.97 } : { scale: 1 }}
                    transition={{ duration: 0.12 }}
                    className="rounded-xl bg-white py-2 text-center text-[14px] font-semibold text-bg"
                  >
                    Move to Tue
                  </motion.span>
                  <span className="rounded-xl bg-white/10 py-2 text-center text-[14px] text-white/80">Keep</span>
                </div>
              </Note>
            </motion.div>
          )}
          {step >= 7 && (
            <motion.div key="done" {...pop}>
              <Note icon={<AppIcon file="microsoft-teams" />} title="Dana Accepted" body="1:1 with Dana is now Tuesday at 3:30. Your afternoon is clear after the budget review." />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- 2. ask about anything you heard ---------- */

const QUESTION = "What did Priya say about the Q1 budget?";
const ANSWER =
  "In today’s design review, Priya said to keep headcount flat and move $40k from events into tooling. Sam agreed, and you said you’d update the budget doc by Friday.";
const WAVE = Array.from({ length: 46 }, (_, i) => 5 + Math.round(Math.abs(Math.sin(i * 0.62) * 16 + Math.sin(i * 1.9) * 7)));

function AskDemo() {
  // 1 start typing, 2 send, 3 searching, 4 answer streams, 5 sources, 6 follow-up
  const { ref, step } = useScript<HTMLDivElement>([500, 2600, 2900, 3900, 6200, 7300]);
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState(0);
  const [words, setWords] = useState(0);
  const all = ANSWER.split(" ");

  useEffect(() => {
    if (step !== 1 || reduce) return;
    const id = setInterval(() => setTyped((n) => Math.min(QUESTION.length, n + 1)), 48);
    return () => clearInterval(id);
  }, [step, reduce]);
  useEffect(() => {
    if (step < 4 || reduce) return;
    const id = setInterval(() => setWords((n) => Math.min(all.length, n + 1)), 70);
    return () => clearInterval(id);
  }, [step, reduce, all.length]);

  const q = reduce || step >= 2 ? QUESTION : QUESTION.slice(0, typed);
  const shown = reduce ? all.length : words;

  return (
    <div ref={ref} className="relative">
      <div className={`${card} flex min-h-[470px] flex-col p-5 sm:p-7`}>
        <div className="flex items-center gap-2.5 border-b border-white/[0.07] pb-4">
          <Mark className="size-5 text-white" />
          <span className="font-logo text-[17px] font-semibold tracking-[-0.02em]">pinpoint</span>
          <span className="ml-auto text-[13px] text-white/45">Ask</span>
        </div>

        <div className="flex-1 space-y-5 py-6">
          <AnimatePresence>
            {step >= 2 && (
              <motion.div key="q" className="flex justify-end" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }}>
                <p className="max-w-[85%] rounded-[22px] rounded-br-md bg-blue px-5 py-3 text-[16px] text-white">{QUESTION}</p>
              </motion.div>
            )}
            {step === 3 && (
              <motion.p key="s" className="flex items-center gap-2.5 text-[14px] text-white/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                <span className="flex h-4 items-center gap-[3px]">
                  {[0, 1, 2, 3].map((i) => (
                    <motion.span key={i} className="w-[3px] rounded-full bg-blue-soft" animate={{ height: [4, 14, 4] }} transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.1 }} />
                  ))}
                </span>
                Searching 3 conversations and 2 docs
              </motion.p>
            )}
            {step >= 4 && (
              <motion.p key="a" className="text-[18px] leading-relaxed" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {all.slice(0, shown).join(" ")}
                {shown < all.length && <span className="caret ml-1 inline-block size-2 rounded-full bg-white align-middle" />}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-white/[0.1] bg-white/[0.04] px-4 py-3">
          <span className={`min-w-0 flex-1 truncate text-[16px] ${q && step < 2 ? "text-white" : "text-white/40"}`}>
            {step < 2 && q ? q : "Ask about anything you heard…"}
            {step === 1 && <span className="caret ml-px inline-block h-[1.1em] w-px translate-y-[3px] bg-white" />}
          </span>
          <motion.span
            animate={step === 2 ? { scale: [1, 0.9, 1] } : { scale: 1 }}
            transition={{ duration: 0.25 }}
            className={`grid size-9 place-items-center rounded-full transition-colors ${step === 1 && typed > 3 ? "bg-blue text-white" : "bg-white/10 text-white/50"}`}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
            </svg>
          </motion.span>
        </div>
      </div>

      {/* sources fan out past the card's edge */}
      <div className="pointer-events-none relative z-20 mt-4 space-y-3 lg:absolute lg:left-[calc(100%-44px)] lg:top-20 lg:mt-0">
        <AnimatePresence>
          {step >= 5 && (
            <motion.div key="clip" {...pop} className={`${card} w-full p-4 lg:w-[350px]`}>
              <div className="flex items-center gap-3">
                <PinIcon size="size-8" />
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold">Heard by Pinpoint</p>
                  <p className="text-[12px] text-white/55">Design Review, today at 1:12 PM</p>
                </div>
              </div>
              <div className="mt-3 flex h-8 items-center justify-between">
                {WAVE.map((h, i) => (
                  <span key={i} className={`w-[3px] rounded-full ${i > 17 && i < 31 ? "bg-blue-soft" : "bg-white/25"}`} style={{ height: h }} />
                ))}
              </div>
              <p className="mt-3 text-[14px] leading-snug text-white/85">
                <span className="text-white/50">Priya:</span> “Let’s keep headcount flat and put the <mark className="rounded bg-blue/35 px-0.5 text-white">$40k from events into tooling</mark>.”
              </p>
            </motion.div>
          )}
          {step >= 5 && (
            <motion.div key="docs" {...pop} transition={{ delay: 0.08 }} className="flex gap-2 lg:pl-10">
              <span className={`${card} flex items-center gap-2 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-3.5 text-[13px]`}>
                <AppIcon file="slack-icon" size="size-6" />
                #finance, Oct 14
              </span>
              <span className={`${card} flex items-center gap-2 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-3.5 text-[13px]`}>
                <AppIcon file="google-drive" size="size-6" />
                Q1 Budget, Draft 3
              </span>
            </motion.div>
          )}
          {step >= 6 && (
            <motion.div key="fu" {...pop}>
              <Note title="Follow-Up Added" body="Update the Q1 budget doc, due Friday. I’ll remind you Thursday afternoon." />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- 3. private by design ---------- */

const models: { id: string; name: string; icon: ReactNode }[] = [
  {
    id: "phone",
    name: "On This iPhone",
    icon: (
      <span className="grid size-8 place-items-center rounded-[9px] bg-white/10">
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <rect x="6.5" y="2.5" width="11" height="19" rx="2.8" />
          <path d="M10.5 18.5h3" strokeLinecap="round" />
        </svg>
      </span>
    ),
  },
  { id: "claude", name: "Claude", icon: <AppIcon file="claude" size="size-8" /> },
  { id: "chatgpt", name: "ChatGPT", icon: <AppIcon file="openai" size="size-8" /> },
  { id: "gemini", name: "Gemini", icon: <AppIcon file="gemini" size="size-8" /> },
  { id: "muse", name: "Muse", icon: <AppIcon file="muse" size="size-8" /> },
];

function Switch({ on }: { on: boolean }) {
  return (
    <span className={`relative inline-flex h-[26px] w-[44px] shrink-0 items-center rounded-full p-[3px] transition-colors duration-200 ${on ? "bg-[#34c759]" : "bg-white/15"}`}>
      <motion.span
        className="size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.35)]"
        initial={false}
        animate={{ x: on ? 18 : 0, scaleX: [1, 1.12, 1] }}
        transition={{ x: { duration: 0.22, ease: easeInOut }, scaleX: { duration: 0.22 } }}
      />
    </span>
  );
}

function PrivacyDemo() {
  // 1 tap Claude, 2 sheet opens, 3 tap Allow, 4 connected, 5 medical toggle on, 6 paused alert
  const { ref, step } = useScript<HTMLDivElement>([900, 1200, 3300, 3600, 4900, 5600]);
  const selected = step >= 4 ? "claude" : "phone";
  const rules = [
    { t: "Delete raw audio after 24 hours", on: true },
    { t: "Process recordings only while charging", on: true },
    { t: "Pause at medical offices", on: step >= 5 },
    { t: "Back up notes to iCloud", on: false },
  ];

  return (
    <div ref={ref} className="relative">
      <div className={`${card} grid gap-6 p-5 sm:p-7 md:grid-cols-[1fr_1.1fr] md:gap-8`}>
        <div>
          <p className="text-[17px] font-medium">Where Pinpoint Thinks</p>
          <p className="text-[13px] text-white/50">Recordings never leave your phone.</p>
          <LayoutGroup id="models">
            <ul className="mt-4 space-y-1">
              {models.map((m) => {
                const on = selected === m.id;
                return (
                  <motion.li
                    key={m.id}
                    animate={m.id === "claude" && (step === 1 || step === 3) ? { scale: 0.97 } : { scale: 1 }}
                    transition={{ duration: 0.12 }}
                    className="relative flex items-center gap-3 rounded-[14px] px-2.5 py-2"
                  >
                    {on && <motion.span layoutId="model-pick" className="absolute inset-0 rounded-[14px] border border-blue/70 bg-blue/15" transition={{ duration: 0.4, ease: easeInOut }} />}
                    <span className="relative">{m.icon}</span>
                    <span className="relative flex-1 text-[16px]">{m.name}</span>
                    {on && (
                      <motion.span layoutId="model-check" className="relative grid size-6 place-items-center rounded-full bg-blue text-white" transition={{ duration: 0.4, ease: easeInOut }}>
                        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      </motion.span>
                    )}
                  </motion.li>
                );
              })}
            </ul>
          </LayoutGroup>
        </div>
        <div>
          <p className="text-[17px] font-medium">Your Rules</p>
          <p className="text-[13px] text-white/50">Change them any time.</p>
          <ul className="mt-4 divide-y divide-white/[0.06]">
            {rules.map((r) => (
              <li key={r.t} className="flex items-center justify-between gap-4 py-3 text-[15px]">
                {r.t}
                <Switch on={r.on} />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* the permission sheet opens over the card, from the row you tapped */}
      <AnimatePresence>
        {step >= 2 && step < 4 && (
          <motion.div
            key="sheet"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: 0.25, ease } }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2, ease } }}
            style={{ transformOrigin: "20% 40%" }}
            className="absolute left-4 right-4 top-16 z-20 mx-auto max-w-[400px] rounded-[24px] border border-white/[0.14] bg-[rgba(34,38,52,0.9)] p-5 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl md:left-[16%] md:right-auto"
          >
            <div className="flex items-center gap-3">
              <AppIcon file="claude" size="size-10" />
              <p className="text-[17px] font-semibold">Use Claude for questions?</p>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-white/80">
              Pinpoint sends only the text of your question and the notes it needs. Audio stays on this iPhone.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <span className="rounded-xl bg-white/10 py-2.5 text-center text-[14px]">Not Now</span>
              <motion.span
                animate={step === 3 ? { scale: 0.97 } : { scale: 1 }}
                transition={{ duration: 0.12 }}
                className="rounded-xl bg-blue py-2.5 text-center text-[14px] font-semibold text-white"
              >
                Allow
              </motion.span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute -bottom-10 right-2 z-20 sm:right-6 lg:-right-16">
        <AnimatePresence>
          {step >= 6 && (
            <motion.div key="paused" {...pop}>
              <Note title="Recording Paused" body="You’re at Dr. Lee’s office, so Pinpoint stopped listening until you leave." />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- sections ---------- */

export function Features() {
  return (
    <>
      <section id="where" aria-labelledby="where-title" className="relative overflow-hidden pb-28 pt-16 lg:pb-32" style={{ background: "linear-gradient(180deg, #05060d 0%, #05060d 62%, #0a1026 100%)" }}>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_62%,rgba(46,107,255,0.16),transparent_70%)]" />
        <div className="relative z-[2] mx-auto max-w-[1240px] px-5 sm:px-8">
          <Heading
            id="where-title"
            align="left"
            title="always know where to be"
            sub="Every calendar on one timeline, with a heads-up before plans collide."
          />
          <div className="mt-10">
            <ScheduleDemo />
          </div>
        </div>
      </section>

      <section id="ask" aria-labelledby="ask-title" className="relative overflow-hidden pb-28 pt-28 lg:pb-32" style={{ background: "linear-gradient(180deg, #0a1026 0%, #0f1a3e 32%, #0f1a3e 68%, #0a1026 100%)" }}>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(45%_50%_at_25%_60%,rgba(255,164,102,0.12),transparent_70%)]" />
        <div className="relative z-[2] mx-auto max-w-[1240px] px-5 sm:px-8">
          <Heading
            id="ask-title"
            align="right"
            title="ask about anything you heard"
            sub="Ask what was decided, and see exactly where Pinpoint heard it."
          />
          <div className="mt-10 lg:-mt-2 lg:w-[620px]">
            <AskDemo />
          </div>
        </div>
      </section>

      <section id="privacy" aria-labelledby="privacy-title" className="relative overflow-hidden pb-32 pt-28" style={{ background: "linear-gradient(180deg, #0a1026 0%, #05060d 32%, #05060d 68%, #0a1026 100%)" }}>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(40%_45%_at_50%_64%,rgba(46,107,255,0.14),transparent_70%)]" />
        <div className="relative z-[2] mx-auto max-w-[1240px] px-5 sm:px-8">
          <Heading
            id="privacy-title"
            align="center"
            title="private by design"
            sub="Recordings stay on your phone, and you choose which model helps."
          />
          <div className="mx-auto mt-10 max-w-[860px]">
            <PrivacyDemo />
          </div>
        </div>
      </section>
    </>
  );
}
