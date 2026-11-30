"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo, type BrandFile } from "./brands";
import { Mark } from "./mark";

const ease = [0.23, 1, 0.32, 1] as const;

/* ---------- shared pieces ---------- */

function AppIcon({ file }: { file: BrandFile }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-white">
      <Logo file={file} tone="original" className="size-[22px]" />
    </span>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[28px] border border-white/[0.09] bg-[#15171d] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_2px_4px_rgba(0,0,0,0.3),0_40px_80px_-30px_rgba(0,0,0,0.8)] sm:p-8 ${className}`}
    >
      {children}
    </div>
  );
}

/** Fades in once as it scrolls into view; children can stagger with `delay`. */
function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.8, ease, delay }}
    >
      {children}
    </motion.div>
  );
}

function Copy({ id, title, body, align }: { id: string; title: string; body: string; align: "left" | "right" | "center" }) {
  const a = { left: "text-left", right: "text-left lg:text-right", center: "text-center mx-auto" }[align];
  return (
    <Reveal className={`max-w-[30rem] ${a}`}>
      <h2 id={id} className="display trim text-[clamp(2.4rem,4.4vw,4rem)]">{title}</h2>
      <p className={`fluid-body mt-6 leading-relaxed text-white/80 ${align === "right" ? "lg:ml-auto" : ""} ${align === "center" ? "mx-auto" : ""}`}>
        {body}
      </p>
    </Reveal>
  );
}

/* ---------- 1. Schedule ---------- */

function ScheduleCard() {
  const rows: { time: string; title: string; where: string; file: BrandFile; note?: ReactNode }[] = [
    { time: "1:00 PM", title: "Design Review", where: "Studio 3", file: "microsoft-outlook" },
    {
      time: "2:30 PM",
      title: "Budget Review",
      where: "Hudson 204",
      file: "google-calendar",
      note: (
        <span className="inline-flex items-center gap-2 rounded-full bg-orange/15 px-3 py-1 text-orange">
          <span className="size-1.5 rounded-full bg-orange" />
          Leave by 2:18, it’s a 12 min walk
        </span>
      ),
    },
    {
      time: "3:30 PM",
      title: "1:1 with Dana",
      where: "Teams call",
      file: "microsoft-teams",
      note: (
        <span className="inline-flex items-center gap-2 rounded-full bg-[#ff6f7d]/15 px-3 py-1 text-[#ff9aa4]">
          <span className="size-1.5 rounded-full bg-[#ff6f7d]" />
          Overlaps your dentist appointment
        </span>
      ),
    },
  ];
  return (
    <Card>
      <div className="flex items-baseline justify-between border-b border-white/[0.07] pb-5">
        <p className="text-2xl font-medium tracking-[-0.02em]">Today</p>
        <p className="tabular-nums text-white/60">Monday, Nov 16</p>
      </div>
      <ul className="mt-2">
        {rows.map((r, i) => (
          <Reveal key={r.time} delay={0.2 + i * 0.12}>
            <li className="flex gap-4 border-b border-white/[0.07] py-5 last:border-0">
              <span className="w-[4.5rem] shrink-0 pt-2 text-[15px] tabular-nums text-white/60">{r.time}</span>
              <AppIcon file={r.file} />
              <div className="min-w-0">
                <p className="text-[17px] font-medium">{r.title}</p>
                <p className="text-[15px] text-white/60">{r.where}</p>
                {r.note && <p className="mt-2.5 text-[14px]">{r.note}</p>}
              </div>
            </li>
          </Reveal>
        ))}
      </ul>
      <Reveal delay={0.65}>
        <div className="mt-2 flex items-center gap-3 rounded-2xl bg-white/[0.05] p-4">
          <p className="flex-1 text-[15px] text-white/85">Move your 1:1 with Dana to Tuesday at 3:30?</p>
          <span className="press rounded-full bg-white px-4 py-2 text-[14px] font-medium text-bg">Move</span>
        </div>
      </Reveal>
    </Card>
  );
}

/* ---------- 2. Ask ---------- */

const ANSWER =
  "Keep headcount flat and move $40k from events into tooling. Sam agreed, and you said you’d update the budget doc by Friday.";

function AskCard() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const words = ANSWER.split(" ");
  const [shown, setShown] = useState(0);
  const count = reduce ? words.length : shown;

  useEffect(() => {
    if (!inView || reduce) return;
    const id = setInterval(() => setShown((n) => (n >= words.length ? n : n + 1)), 70);
    return () => clearInterval(id);
  }, [inView, reduce, words.length]);

  const done = count >= words.length;
  return (
    <Card>
      <div ref={ref} className="flex justify-end">
        <p className="max-w-[85%] rounded-[22px] rounded-br-md bg-[#2e6bff] px-5 py-3 text-[17px] text-white">
          What did Priya say about the Q1 budget?
        </p>
      </div>
      <div className="mt-6">
        <p className="flex items-center gap-2 text-[15px] text-white/70">
          <Mark className="size-4 text-white" />
          <span className="font-logo font-semibold text-white">pinpoint</span>
        </p>
        <p className="mt-3 min-h-[5.6em] text-[19px] leading-relaxed">
          {words.slice(0, count).join(" ")}
          {!done && <span className="caret ml-1 inline-block size-2 rounded-full bg-orange align-middle" />}
        </p>
      </div>
      <motion.div
        initial={false}
        animate={{ opacity: done ? 1 : 0, y: done ? 0 : 8 }}
        transition={{ duration: 0.4, ease }}
        className="mt-6 space-y-2 border-t border-white/[0.07] pt-5"
      >
        <p className="text-[13px] text-white/50">From</p>
        <p className="flex items-center gap-3 text-[15px]">
          <span className="grid size-9 place-items-center rounded-[9px] bg-bg shadow-[0_0_0_1px_rgba(255,255,255,0.14)]">
            <Mark className="size-4 text-white" />
          </span>
          <span>
            Heard by Pinpoint <span className="text-white/55">in Design Review, today at 1:12 PM</span>
          </span>
        </p>
        <p className="flex items-center gap-3 text-[15px]">
          <AppIcon file="slack-icon" />
          <span>
            #finance <span className="text-white/55">thread, Oct 14</span>
          </span>
        </p>
        <p className="flex items-center gap-3 text-[15px]">
          <AppIcon file="google-drive" />
          <span>
            Q1 Budget, Draft 3 <span className="text-white/55">in Drive</span>
          </span>
        </p>
      </motion.div>
    </Card>
  );
}

/* ---------- 3. Privacy ---------- */

function Toggle({ on }: { on: boolean }) {
  return (
    <span className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-[3px] ${on ? "bg-[#34c759]" : "bg-white/15"}`}>
      <span className={`size-[22px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.35)] ${on ? "translate-x-5" : ""}`} />
    </span>
  );
}

function PrivacyCard() {
  const where: { label: string; desc: string; icon: ReactNode; on?: boolean }[] = [
    {
      label: "On This iPhone",
      desc: "Nothing leaves your phone",
      on: true,
      icon: (
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <rect x="6.5" y="2.5" width="11" height="19" rx="2.8" />
          <path d="M10.5 18.5h3" strokeLinecap="round" />
        </svg>
      ),
    },
    { label: "Claude by Anthropic", desc: "Approved connection, off unless you choose it", icon: <Logo file="claude" tone="original" className="size-5" /> },
    { label: "ChatGPT by OpenAI", desc: "Approved connection, off unless you choose it", icon: <Logo file="openai" tone="original" className="size-5 invert" /> },
  ];
  const rules = [
    { t: "Delete raw audio after 24 hours", on: true },
    { t: "Pause recording at medical offices", on: true },
    { t: "Process new recordings only while charging", on: true },
    { t: "Back up notes to iCloud", on: false },
  ];
  return (
    <Card className="grid gap-8 md:grid-cols-2 md:gap-10">
      <div>
        <p className="text-xl font-medium tracking-[-0.02em]">Where Pinpoint Thinks</p>
        <ul className="mt-5 space-y-2.5">
          {where.map((w, i) => (
            <Reveal key={w.label} delay={0.15 + i * 0.1}>
              <li
                className={`flex items-center gap-4 rounded-2xl border p-4 ${
                  w.on ? "border-[#2e6bff]/70 bg-[#2e6bff]/12" : "border-white/[0.08] bg-white/[0.03]"
                }`}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.07] text-white">{w.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-medium">{w.label}</span>
                  <span className="block text-[14px] text-white/60">{w.desc}</span>
                </span>
                {w.on && (
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#2e6bff] text-white">
                    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                )}
              </li>
            </Reveal>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-xl font-medium tracking-[-0.02em]">Your Rules</p>
        <ul className="mt-5">
          {rules.map((r, i) => (
            <Reveal key={r.t} delay={0.3 + i * 0.1}>
              <li className="flex items-center justify-between gap-4 border-b border-white/[0.07] py-4 text-[16px] last:border-0">
                {r.t}
                <Toggle on={r.on} />
              </li>
            </Reveal>
          ))}
        </ul>
      </div>
    </Card>
  );
}

/* ---------- sections ---------- */

export function Features() {
  return (
    <>
      <section id="where" aria-labelledby="where-title" className="relative overflow-hidden bg-bg py-28 sm:py-36">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_60%_at_85%_60%,rgba(46,107,255,0.22),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div>
            <Copy
              id="where-title"
              align="left"
              title="Always Know Where to Be"
              body="Pinpoint puts every calendar on one timeline, tells you when to leave, and flags plans that collide before they do."
            />
          </div>
          <Reveal delay={0.1}>
            <ScheduleCard />
          </Reveal>
        </div>
      </section>

      <section id="ask" aria-labelledby="ask-title" className="relative overflow-hidden bg-bg py-28 sm:py-36">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_60%_at_15%_50%,rgba(255,164,102,0.14),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <Reveal delay={0.1} className="order-2 lg:order-1">
            <AskCard />
          </Reveal>
          <div className="order-1 lg:order-2">
            <Copy
              id="ask-title"
              align="right"
              title="Ask About Anything You Heard"
              body="Pinpoint remembers your conversations, so you can ask what was decided and see exactly where it came from."
            />
          </div>
        </div>
      </section>

      <section id="privacy" aria-labelledby="privacy-title" className="relative overflow-hidden bg-bg py-28 sm:py-36">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_100%,rgba(46,107,255,0.22),transparent_70%)]" />
        <div className="relative mx-auto max-w-[1000px] px-5 sm:px-8">
          <div>
            <Copy
              id="privacy-title"
              align="center"
              title="Private by Design"
              body="Recordings stay on your phone, and you decide when Pinpoint thinks and whether an approved model ever helps."
            />
          </div>
          <Reveal delay={0.1} className="mt-14">
            <PrivacyCard />
          </Reveal>
        </div>
      </section>
    </>
  );
}
