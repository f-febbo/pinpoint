import { NOW, answers, fmt, span, today, type Answer, type FollowUp, type Recording } from "./data";

const STOP = new Set(
  "a an the and or but to of in on at for with about from by is are was were be been do does did i me my we our you your it its this that what who whom when where why how which any anything there here have has had can could should would will shall did done get got tell show say said need needs want know about who whom whose".split(
    " ",
  ),
);
const words = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9$ ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

const first = (n: string) => n.split(" ")[0];
const where = (p: string) => (/call|zoom|meet|phone/i.test(p) ? `on ${p.replace(/ call$/i, "")}` : `at ${p}`);

const roles: Record<string, string> = {
  "Priya Raman": "your head of product",
  "Sam Okafor": "your finance lead",
  "Ortiz Vega": "your design lead",
  "Dana Cole": "your contact at Halden, handling the Q3 renewal",
  "Marisol Diaz": "your account lead for Halden",
};

/** Answers anything by searching the canned answers, then the day's events, follow-ups and transcripts. */
export function answer(q: string, followups: FollowUp[], recordings: Recording[]): Answer {
  const t = q.toLowerCase();
  const qw = words(q);

  // who someone is, and what's open with them
  const who = t.match(/\bwho(?:'s| is)\s+([a-z]+)/);
  if (who) {
    const name = Object.keys(roles).find((n) => n.toLowerCase().startsWith(who[1]));
    if (name) {
      const met = today.filter((e) => e.people.includes(name)).map((e) => e.title);
      const owed = followups.filter((f) => !f.done && f.text.toLowerCase().includes(first(name).toLowerCase())).map((f) => f.text.charAt(0).toLowerCase() + f.text.slice(1));
      return {
        keys: [],
        q,
        a: `${name} is ${roles[name]}.${met.length ? ` You’re together in ${met.join(" and ")} today.` : ""}${owed.length ? ` Still open: ${owed.join(", and ")}.` : ""}`,
        sources: [{ icon: "pinpoint", label: `${first(name)} in your contacts` }],
      };
    }
  }

  // 1. a written answer for the common questions
  let best: Answer | null = null;
  let score = 0;
  for (const a of answers) {
    const s = a.keys.reduce((n, k) => n + (t.includes(k) ? 1 : 0), 0);
    if (s > score) [score, best] = [s, a];
  }
  // 2. search everything Pinpoint knows
  type Hit = { score: number; text: string; source: Answer["sources"][number] };
  const hits: Hit[] = [];
  const scoreOf = (hay: string) => {
    const h = hay.toLowerCase();
    return qw.reduce((n, w) => n + (h.includes(w) ? 1 : 0), 0);
  };
  const timeQ = /\b(when|where|what time|schedule|meeting|calendar)\b/.test(t);
  for (const e of today) {
    // attendees count for less than what the event is actually about
    const s = scoreOf([e.title, e.place, e.detail, ...(e.notes ?? [])].join(" ")) + scoreOf(e.people.join(" ")) * 0.4 + (timeQ ? 0.5 : 0);
    const others = e.people.map(first).filter((n) => !e.title.includes(n) && n !== "Frankie");
    if (s >= 0.9)
      hits.push({
        score: s,
        text: `${e.title} ${e.end <= NOW ? "was" : "is at"} ${span(e)} ${where(e.place)}${others.length ? `, with ${others.join(", ")}` : ""}.`,
        source: { icon: e.source === "personal" ? "personal" : e.source, label: `${e.title}, ${fmt(e.start)}` },
      });
  }
  for (const f of followups) {
    const s = scoreOf(f.text + " " + (f.heard ?? ""));
    if (s)
      hits.push({
        score: s,
        text: f.who === "you" ? `You still need to ${f.text.charAt(0).toLowerCase() + f.text.slice(1)}${f.due !== "No date" ? `, due ${f.due.toLowerCase().startsWith("before") ? f.due.toLowerCase() : f.due}` : ""}.` : `You’re waiting on this: ${f.text.toLowerCase()}.`,
        source: { icon: f.source, label: f.heard ?? "Follow-Ups" },
      });
  }
  for (const r of recordings)
    for (const l of r.lines) {
      const s = scoreOf(l.text) + scoreOf(l.who) * 0.6 + (l.tag ? 0.3 : 0);
      if (s >= 0.9)
        hits.push({
          score: s,
          text: `In ${r.title.toLowerCase().startsWith("call") ? "your " + r.title.toLowerCase() : r.title}, ${first(l.who) === "Frankie" ? "you" : first(l.who)} said “${l.text}”`,
          source: { icon: "pinpoint", label: `Heard in ${r.title}, ${l.at}` },
        });
    }

  hits.sort((a, b) => b.score - a.score);
  // a written answer wins unless something in the data fits the question better
  if (best && score >= 1 && score + 0.5 >= (hits[0]?.score ?? 0)) return best;
  const top = hits.filter((h) => h.score >= (hits[0]?.score ?? 0) - 0.6).slice(0, 3);
  if (top.length) {
    const seen = new Set<string>();
    return {
      keys: [],
      q,
      a: top.map((h) => h.text).join(" "),
      sources: top.map((h) => h.source).filter((s) => (seen.has(s.label) ? false : (seen.add(s.label), true))),
    };
  }

  // 3. nothing matched: still be useful
  const owed = followups.filter((f) => f.who === "you" && !f.done).length;
  return {
    keys: [],
    q,
    a: `Nothing in your conversations, calendars or apps mentions that yet. For today: your next stop is Budget Review at 2:30 in Hudson 204, and ${owed} follow-up${owed === 1 ? " is" : "s are"} waiting on you. Try asking about a person, a meeting or a decision.`,
    sources: [{ icon: "google-calendar", label: "Budget Review, 2:30 PM" }],
  };
}

/**
 * Everything the on-device model needs to answer: the day, open follow-ups,
 * who's who, and the transcript lines that best match the question.
 * The quick-search answer is included as a strong hint, and its sources are cited.
 */
export function context(q: string, followups: FollowUp[], recordings: Recording[], clash: "open" | "moved" | "kept") {
  const quick = answer(q, followups, recordings);
  const qw = words(q);
  const scoreOf = (hay: string) => {
    const h = hay.toLowerCase();
    return qw.reduce((n, w) => n + (h.includes(w) ? 1 : 0), 0);
  };

  const schedule = today
    .map((e) => {
      const moved = clash === "moved" && e.id === "dana";
      const time = moved ? "moved to Tuesday 3:30 – 4:15 PM" : span(e);
      const status = moved ? "" : e.end <= NOW ? " (already happened)" : "";
      const ppl = e.people.filter((p) => p !== "Frankie Miles").join(", ");
      return `- ${time}: ${e.title} ${where(e.place)}${ppl ? `, with ${ppl}` : ""}${status}. ${e.detail}.${e.notes ? " Notes: " + e.notes.join("; ") + "." : ""}`;
    })
    .join("\n");
  const clashNote =
    clash === "open"
      ? "The 1:1 with Dana (3:30) overlaps the dentist (3:45). Both are free Tuesday at 3:30."
      : clash === "moved"
        ? "The 1:1 with Dana was moved to Tuesday at 3:30, so the dentist is clear."
        : "Frankie chose to keep both the 1:1 with Dana and the dentist, and will leave Dana at 3:40.";

  const open = followups
    .filter((f) => !f.done)
    .map((f) => `- ${f.who === "you" ? "Frankie owes" : "Waiting on someone else"}: ${f.text} (due ${f.due}; from ${f.heard ?? "the app"})`)
    .join("\n");

  const lines = recordings
    .flatMap((r) => r.lines.map((l) => ({ r, l, s: scoreOf(l.text) + scoreOf(l.who) * 0.6 + (l.tag ? 0.2 : 0) })))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 8)
    .map(({ r, l }) => `- In "${r.title}" (${r.when}), ${l.who} said at ${l.at}: "${l.text}"`)
    .join("\n");

  const people = Object.entries(roles)
    .map(([n, r]) => `- ${n}: ${r.replace(/^your /, "Frankie's ")}`)
    .join("\n");

  const system = `You are Pinpoint, a personal assistant that lives on a wearable pin and the user's phone. The user is Frankie Miles. It is Monday, November 16, 2026, 2:06 PM.
Answer in one to three short, friendly sentences, speaking to Frankie as "you". Use only the facts below. If the facts don't cover the question, say you haven't heard or read anything about it yet. Never invent names, times or numbers. Use plain text, no lists or markdown.

TODAY'S SCHEDULE
${schedule}
${clashNote}
Next up: Budget Review at 2:30 in Hudson 204, a 12 minute walk, so leave by 2:18.

OPEN FOLLOW-UPS
${open || "- none"}

PEOPLE
${people}

WHAT PINPOINT HEARD (most relevant)
${lines || "- nothing relevant"}

QUICK SEARCH RESULT (likely the right answer)
${quick.a}`;

  return { system, sources: quick.sources, fallback: quick };
}
