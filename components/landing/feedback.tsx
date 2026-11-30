"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import form from "@/lib/form.json";
import { Explainer } from "./explainer";
import { Heading } from "./features";
import { Mark } from "./mark";
import { Wordmark } from "./wordmark";

type Q = {
  entry: string;
  type: "text" | "paragraph" | "radio" | "dropdown" | "checkbox" | "scale";
  label: string;
  description?: string;
  required: boolean;
  options?: string[];
  min?: number;
  max?: number;
  minLabel?: string;
  maxLabel?: string;
};

const questions = form.questions as Q[];
const ACTION = `https://docs.google.com/forms/d/e/${form.id}/formResponse`;

/**
 * A question like "Pick one:\n1) a pin that...\n2) a widget that..." with options
 * "1) Pin" / "2) Widget" becomes a heading plus option cards that carry their description.
 */
function splitNumbered(q: Q) {
  const lines = q.label.split("\n").map((l) => l.trim()).filter(Boolean);
  const described = new Map<string, string>();
  const rest: string[] = [];
  for (const l of lines) {
    const m = l.match(/^(\d+)\)\s*(.+)$/);
    if (m) described.set(m[1], m[2]);
    else rest.push(l);
  }
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1).replace(/\.?$/, ".");
  const options = (q.options ?? []).map((o) => {
    const dash = o.match(/^(.+?)\s+[–—-]\s+(.+)$/); // "Wearable pin – capture reminders…"
    if (dash) return { value: o, title: dash[1], desc: cap(dash[2]) };
    const m = o.match(/^(\d+)\)\s*(.+)$/);
    const desc = m ? described.get(m[1]) : undefined;
    return { value: o, title: m ? m[2] : o, desc: desc ? cap(desc) : undefined };
  });
  return { heading: rest.join(" ") || q.label, options };
}

const inputCls =
  "w-full rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-[1.02rem] text-text outline-none transition-colors placeholder:text-dim hover:border-white/25 focus-visible:border-blue focus-visible:shadow-[0_0_0_4px_rgba(46,107,255,0.18)] focus-visible:outline-none";

function Field({ q, value, set }: { q: Q; value: string | string[] | undefined; set: (v: string | string[]) => void }) {
  const id = q.entry.replace(".", "-");
  const req = q.required ? <span className="text-white/45"> *</span> : null;

  if (q.type === "radio" || q.type === "checkbox") {
    const { heading, options } = splitNumbered(q);
    const list = Array.isArray(value) ? value : value ? [value] : [];
    const cards = options.some((o) => o.desc);
    return (
      <fieldset>
        <legend className="mb-3 text-[17px] font-semibold leading-snug">
          {heading}
          {req}
        </legend>
        <div className={cards ? "grid gap-3 sm:grid-cols-2" : "flex flex-wrap gap-2"}>
          {options.map((o) => {
            const on = list.includes(o.value);
            const toggle = () =>
              q.type === "radio" ? set(o.value) : set(on ? list.filter((x) => x !== o.value) : [...list, o.value]);
            return (
              <label
                key={o.value}
                className={`cursor-pointer border transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-soft ${
                  cards ? "rounded-2xl p-5" : "rounded-full px-5 py-3"
                } ${on ? "border-blue/70 bg-blue/12" : "border-white/10 bg-white/[0.04] hover:border-white/25"}`}
              >
                <input type={q.type} name={id} value={o.value} checked={on} onChange={toggle} className="sr-only" />
                {cards ? (
                  <span className="flex items-start gap-4">
                    <span
                      className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${on ? "border-blue" : "border-white/30"}`}
                    >
                      {on && <span className="size-2 rounded-full bg-blue" />}
                    </span>
                    <span>
                      <span className="block text-[17px] font-semibold">{o.title}</span>
                      {o.desc && <span className="mt-1 block text-[14px] leading-snug text-white/60">{o.desc}</span>}
                    </span>
                  </span>
                ) : (
                  o.title
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }

  if (q.type === "scale") {
    const ends = q.label.match(/\(\s*\d+\s+(?:being|is|=)\s+(.+?)\s+and\s+\d+\s+(?:being|is|=)\s+(.+?)\s*\)/i);
    const label = ends ? q.label.replace(ends[0], "").trim() : q.label;
    const lo = q.minLabel || (ends ? ends[1].charAt(0).toUpperCase() + ends[1].slice(1) : "");
    const hi = q.maxLabel || (ends ? ends[2].charAt(0).toUpperCase() + ends[2].slice(1) : "");
    const nums = Array.from({ length: (q.max ?? 5) - (q.min ?? 1) + 1 }, (_, i) => String((q.min ?? 1) + i));
    return (
      <fieldset>
        <legend className="mb-3 text-[17px] font-semibold leading-snug">
          {label}
          {req}
        </legend>
        <div className="flex gap-2">
          {nums.map((n) => (
            <label
              key={n}
              className={`grid h-12 flex-1 cursor-pointer place-items-center rounded-2xl border tabular-nums transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-soft ${
                value === n ? "border-blue/70 bg-blue/12" : "border-white/10 bg-white/[0.04] hover:border-white/25"
              }`}
            >
              <input type="radio" name={id} value={n} checked={value === n} onChange={() => set(n)} className="sr-only" />
              {n}
            </label>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[13px] text-white/55">
          <span>{lo}</span>
          <span>{hi}</span>
        </div>
      </fieldset>
    );
  }

  if (q.type === "dropdown") {
    return (
      <div>
        <label htmlFor={id} className="mb-3 block text-[17px] font-semibold leading-snug">
          {q.label}
          {req}
        </label>
        <select id={id} value={(value as string) ?? ""} onChange={(e) => set(e.target.value)} className={inputCls}>
          <option value="">Choose one</option>
          {q.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>
    );
  }

  const isEmail = /e-?mail/i.test(q.label);
  return (
    <div>
      <label htmlFor={id} className="mb-3 block text-[17px] font-semibold leading-snug">
        {q.label}
        {req}
      </label>
      {q.description && <p className="-mt-2 mb-4 text-muted">{q.description}</p>}
      {q.type === "paragraph" ? (
        <textarea id={id} rows={4} value={(value as string) ?? ""} onChange={(e) => set(e.target.value)} className={`${inputCls} resize-y`} />
      ) : (
        <input
          id={id}
          type={isEmail ? "email" : "text"}
          autoComplete={isEmail ? "email" : undefined}
          placeholder={isEmail ? "you@email.com" : undefined}
          value={(value as string) ?? ""}
          onChange={(e) => set(e.target.value)}
          className={inputCls}
        />
      )}
    </div>
  );
}

type Status = "idle" | "sending" | "sent" | "error" | "missing" | "email" | "empty";

/** Picking an option answers back the way Pinpoint would: with a notification. */
function choiceNote(v: string) {
  if (/^wearable pin|^1\) pin/i.test(v)) return { title: "Pin It Is", body: "Clip it on and capture reminders without reaching for your phone." };
  if (/^phone widget|widget/i.test(v)) return { title: "Widget It Is", body: "Your reminders on your home screen, one tap away. No extra hardware." };
  if (/^both/i.test(v)) return { title: "Best of Both", body: "Pin when your hands are full, widget when your phone’s already out." };
  if (/^neither/i.test(v)) return { title: "Fair Enough", body: "Tell us why below. That helps us most of all." };
  return { title: "Noted", body: `You picked ${v}. Thanks for helping us decide.` };
}

function ChoiceNote({ value }: { value?: string }) {
  const n = value ? choiceNote(value) : null;
  return (
    <div className="pointer-events-none absolute -top-14 right-4 z-20 sm:right-8 lg:-right-6 lg:-top-12" aria-live="polite">
      <AnimatePresence mode="popLayout">
        {n && (
          <motion.div
            key={value}
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.35, ease: [0.23, 1, 0.32, 1] } }}
            exit={{ opacity: 0, scale: 0.97, y: -6, transition: { duration: 0.2 } }}
            className="w-[340px] max-w-[calc(100vw-2.5rem)] rounded-[22px] border border-white/[0.14] bg-[rgba(34,38,52,0.85)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_24px_60px_-12px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-bg shadow-[0_0_0_1px_rgba(255,255,255,0.14)]">
                <Mark className="size-5 text-white" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[15px] font-semibold text-white">{n.title}</p>
                  <span className="text-[12px] text-white/55">now</span>
                </div>
                <p className="text-[14px] leading-snug text-white/85">{n.body}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Feedback() {
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [status, setStatus] = useState<Status>("idle");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const filled = (v: string | string[] | undefined) => (Array.isArray(v) ? v.length > 0 : !!v?.trim());
    if (questions.some((q) => q.required && !filled(answers[q.entry]))) return setStatus("missing");
    if (!questions.some((q) => filled(answers[q.entry]))) return setStatus("empty");
    const emailQ = questions.find((q) => /e-?mail/i.test(q.label));
    const email = emailQ && (answers[emailQ.entry] as string | undefined);
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return setStatus("email");

    const body = new URLSearchParams();
    for (const q of questions) {
      const v = answers[q.entry];
      if (Array.isArray(v)) v.forEach((x) => body.append(q.entry, x));
      else if (v?.trim()) body.append(q.entry, v.trim());
    }
    body.append("pageHistory", form.pageHistory);

    setStatus("sending");
    try {
      // Google Forms doesn't allow reading the reply cross-origin, so this is a
      // fire-and-forget POST; it lands in the form's responses like any other.
      await fetch(ACTION, { method: "POST", mode: "no-cors", body });
      setStatus("sent");
      setAnswers({});
    } catch {
      setStatus("error");
    }
  };

  const messages: Partial<Record<Status, string>> = {
    missing: "Answer the questions marked * first.",
    empty: "Answer at least one question to send.",
    email: "That email doesn’t look right.",
    error: "That didn’t go through. Check your connection and try again.",
  };

  return (
    <section id="feedback" aria-labelledby="feedback-title" className="relative overflow-hidden pb-28 pt-28" style={{ background: "linear-gradient(180deg, #0a1026 0%, #0f1a3e 30%, #0f1a3e 72%, #070a18 100%)" }}>
      <div className="relative z-[2] mx-auto max-w-[1240px] px-5 sm:px-8">
        <Heading
          id="feedback-title"
          align="center"
          title="help us build it right"
          sub="Watch the two-minute explainer, then tell us which Pinpoint you’d use."
        />

        <div className="mx-auto mt-12 max-w-[860px]">
          <Explainer />
        </div>

        <div className="relative mx-auto mt-10 max-w-[760px]">
          <div className="demo relative rounded-[26px] border border-white/[0.09] bg-[#14161c]/95 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_2px_4px_rgba(0,0,0,0.3),0_50px_100px_-30px_rgba(0,0,0,0.9)] backdrop-blur sm:p-8">
            <ChoiceNote value={(() => { const q = questions.find((x) => x.type === "radio"); const v = q && answers[q.entry]; return typeof v === "string" ? v : undefined; })()} />
          {status === "sent" ? (
            <div className="p-2" role="status">
              <Mark className="size-10 text-blue-soft" />
              <p className="display mt-6 text-4xl">thank you.</p>
              <p className="mt-3 max-w-md text-white">Your answers are in, and we’ll be in touch before launch if you left your email.</p>
              <button type="button" onClick={() => setStatus("idle")} className="mt-8 text-sm text-blue-soft underline underline-offset-4">
                Send another response
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-8">
              {questions.map((q) => (
                <Field
                  key={q.entry}
                  q={q}
                  value={answers[q.entry]}
                  set={(v) => {
                    setAnswers((a) => ({ ...a, [q.entry]: v }));
                    if (status !== "idle" && status !== "sending") setStatus("idle");
                  }}
                />
              ))}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="press rounded-full bg-white px-8 py-3.5 text-[15px] font-semibold text-bg shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_1px_2px_rgba(0,0,0,0.3),0_8px_24px_-8px_rgba(255,255,255,0.35)] transition-colors hover:bg-white/90 disabled:opacity-60"
                >
                  {status === "sending" ? "Sending…" : "Send"}
                </button>
                <p aria-live="polite" className="text-[14px] text-white/60">
                  {messages[status]}
                </p>
              </div>
            </form>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-bg">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <a href="#top" className="flex items-center gap-2.5 text-lg" aria-label="pinpoint, back to top">
          <Mark className="size-6" />
          <Wordmark />
        </a>
        <p className="text-sm text-muted">© 2026 pinpoint</p>
      </div>
    </footer>
  );
}
