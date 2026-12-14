import { answers, fmt, roles, span, today, type Answer, type AnswerSource, type FollowUp, type Recording } from "./data";
import { D } from "./dates";
import { agenda, clock, leaveAt, upNext } from "./derive";

/** Everything an answer can draw on: the data, and where the day stands right now. */
export type Know = { followups: FollowUp[]; recordings: Recording[]; clash: "open" | "moved" | "kept"; now: number; routing: boolean };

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
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const where = (p: string) => (/call|zoom|meet|phone/i.test(p) ? `on ${p.replace(/ call$/i, "")}` : `at ${p}`);

/* ---------- answers that follow the day as it changes ---------- */

function nextAnswer(q: string, k: Know): Answer {
  const { cur, next } = upNext(k.now, k.clash);
  const sources: AnswerSource[] = [];
  let a = cur ? `You’re in ${cur.title} until ${clock(cur.end)}. ` : "";
  let action: Answer["action"];
  if (!next) a += cur ? "After that, nothing else is on your calendar today." : "Nothing else is on your calendar today.";
  else {
    a += `${cur ? "Then it’s " : ""}${next.title} at ${clock(next.start)} ${where(next.place).replace(/^at /, "in ")}.`;
    sources.push({ icon: next.source, label: `${next.title}, ${fmt(next.start)}`, view: "today" });
    if (next.walk && !cur) {
      if (k.routing) a += ` You’re on your way, arriving right at ${clock(next.start)}.`;
      else {
        a += k.now < leaveAt(next) ? ` It’s a ${next.walk} minute walk, so leave by ${clock(leaveAt(next))}.` : ` It’s a ${next.walk} minute walk, so leave now.`;
        action = "route";
      }
      sources.push({ icon: "google-maps", label: `${next.walk} min walk to ${next.place}`, view: "today" });
    }
    if (k.clash === "open" && k.now < 15.5 && next.id !== "dentist") a += next.id === "dana" ? " It overlaps the dentist at 3:45." : " After that, your 1:1 with Dana at 3:30 overlaps the dentist.";
  }
  return { keys: [], q, a, sources, action };
}

function behindAnswer(q: string, k: Know): Answer {
  const owed = k.followups.filter((f) => f.who === "you" && !f.done);
  if (!owed.length) return { keys: [], q, a: "Nothing is waiting on you right now. You’re all caught up.", sources: [] };
  const say = (f: FollowUp) => `${lower(f.text)}${f.due === "No date" ? "" : ` (${/^(today|tomorrow|this|before)/i.test(f.due) ? f.due.toLowerCase() : f.due})`}`;
  const top = owed.slice(0, 3);
  const list = top.map(say);
  const more = owed.length - top.length;
  const joined = list.length > 1 ? `${list.slice(0, -1).join(", ")}${more ? "," : " and"} ${list[list.length - 1]}` : list[0];
  return {
    keys: [],
    q,
    a: `${owed.length === 1 ? "One thing is" : `${owed.length} things are`} waiting on you: ${joined}${more ? `, and ${more} more` : ""}.`,
    sources: top.map((f) => ({ icon: f.source, label: f.heard ?? f.text, ...(f.rec ? { rec: f.rec } : { view: "followups" as const }) })),
  };
}

function danaAnswer(q: string, k: Know, base: Answer): Answer {
  const reply = k.followups.find((f) => f.id === "u1");
  const waiting = reply && !reply.done;
  const meet = k.clash === "moved" ? `Your 1:1 with her is now ${D.tue.long} at 3:30.` : k.now < 15.5 ? "You also have a 1:1 with her at 3:30." : "";
  return {
    ...base,
    q,
    a: `${waiting ? "Dana is waiting on your answer about the Q3 renewal. She first asked two days ago and followed up this morning." : "You’ve answered Dana about the Q3 renewal, so nothing is waiting on you there."} ${meet}`.trim(),
  };
}

function clashAnswer(q: string, k: Know, base: Answer): Answer {
  if (k.clash === "open")
    return { ...base, q, a: `Your 1:1 with Dana at 3:30 overlaps the dentist at 3:45. You and Dana are both free ${D.tue.long} at 3:30.`, action: "clash" };
  if (k.clash === "moved") return { ...base, q, a: `No conflicts left. You moved the 1:1 with Dana to ${D.tue.long} at 3:30, so the dentist is clear.` };
  return { ...base, q, a: "You chose to keep both. Wrap up with Dana by 3:40 and you’ll make the dentist at 3:45." };
}

/** Answers anything by searching the canned answers, then the day's events, follow-ups and transcripts. */
export function answer(q: string, k: Know): Answer {
  const { followups, recordings } = k;
  const t = q.toLowerCase();
  const qw = words(q);

  // who someone is, and what's open with them
  const who = t.match(/\bwho(?:'s| is)\s+([a-z]+)/);
  if (who) {
    const name = Object.keys(roles).find((n) => n.toLowerCase().startsWith(who[1]));
    if (name) {
      const met = agenda(k.clash).filter((e) => e.people.includes(name)).map((e) => e.title);
      const owed = followups.filter((f) => !f.done && f.text.toLowerCase().includes(first(name).toLowerCase())).map((f) => lower(f.text));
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
  type Hit = { score: number; text: string; source: AnswerSource };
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
        text: `${e.title} ${e.end <= k.now ? "was" : "is at"} ${span(e)} ${where(e.place)}${others.length ? `, with ${others.join(", ")}` : ""}.`,
        source: { icon: e.source, label: `${e.title}, ${fmt(e.start)}`, view: "today" },
      });
  }
  for (const f of followups) {
    const s = scoreOf(f.text + " " + (f.heard ?? ""));
    if (s)
      hits.push({
        score: s,
        text: f.who === "you" ? `You still need to ${lower(f.text)}${f.due !== "No date" ? `, due ${f.due.toLowerCase().startsWith("before") ? f.due.toLowerCase() : f.due}` : ""}.` : `You’re waiting on this: ${f.text.toLowerCase()}.`,
        source: { icon: f.source, label: f.heard ?? "Follow-Ups", ...(f.rec ? { rec: f.rec } : { view: "followups" as const }) },
      });
  }
  for (const r of recordings)
    for (const l of r.lines) {
      const s = scoreOf(l.text) + scoreOf(l.who) * 0.6 + (l.tag ? 0.3 : 0);
      if (s >= 0.9)
        hits.push({
          score: s,
          text: `In ${r.title.toLowerCase().startsWith("call") ? "your " + r.title.toLowerCase() : r.title}, ${first(l.who) === "Frankie" ? "you" : first(l.who)} said “${l.text}”`,
          source: { icon: "pinpoint", label: `Heard in ${r.title}, ${l.at}`, rec: [r.id, l.at] },
        });
    }

  hits.sort((a, b) => b.score - a.score);
  // a written answer wins unless something in the data fits the question better
  if (best && score >= 1 && score + 0.5 >= (hits[0]?.score ?? 0)) {
    if (best.live === "next") return nextAnswer(q, k);
    if (best.live === "behind") return behindAnswer(q, k);
    if (best.live === "dana") return danaAnswer(q, k, best);
    if (best.live === "clash") return clashAnswer(q, k, best);
    return best;
  }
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
  const { next } = upNext(k.now, k.clash);
  const owed = followups.filter((f) => f.who === "you" && !f.done).length;
  const stop = next ? `your next stop is ${next.title} at ${clock(next.start)} ${where(next.place).replace(/^at /, "in ")}` : "nothing else is on your calendar";
  return {
    keys: [],
    q,
    a: `Nothing in your conversations, calendars or apps mentions that yet. For today: ${stop}, and ${owed} follow-up${owed === 1 ? " is" : "s are"} waiting on you. Try asking about a person, a meeting or a decision.`,
    sources: next ? [{ icon: next.source, label: `${next.title}, ${fmt(next.start)}`, view: "today" }] : [],
  };
}

/**
 * Everything the on-device model needs to answer: the day, open follow-ups,
 * who's who, and the transcript lines that best match the question.
 * The quick-search answer is included as a strong hint, and its sources are cited.
 */
export function context(q: string, k: Know) {
  const { followups, recordings, clash } = k;
  const quick = answer(q, k);
  const qw = words(q);
  const scoreOf = (hay: string) => {
    const h = hay.toLowerCase();
    return qw.reduce((n, w) => n + (h.includes(w) ? 1 : 0), 0);
  };

  const schedule = today
    .map((e) => {
      const moved = clash === "moved" && e.id === "dana";
      const time = moved ? `moved to ${D.tue.long} 3:30 – 4:15 PM` : span(e);
      const status = moved ? "" : e.end <= k.now ? " (already happened)" : e.start <= k.now ? " (happening now)" : "";
      const ppl = e.people.filter((p) => p !== "Frankie Miles").join(", ");
      return `- ${time}: ${e.title} ${where(e.place)}${ppl ? `, with ${ppl}` : ""}${status}. ${e.detail}.${e.notes ? " Notes: " + e.notes.join("; ") + "." : ""}`;
    })
    .join("\n");
  const clashNote =
    clash === "open"
      ? `The 1:1 with Dana (3:30) overlaps the dentist (3:45). Both are free ${D.tue.long} at 3:30.`
      : clash === "moved"
        ? `The 1:1 with Dana was moved to ${D.tue.long} at 3:30, so the dentist is clear.`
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

  const system = `You are Pinpoint, a personal assistant that lives on a wearable pin and the user's phone. The user is Frankie Miles. It is ${D.today.prompt}, ${fmt(k.now)}.
Answer in one to three short, friendly sentences, speaking to Frankie as "you". Use only the facts below. If the facts don't cover the question, say you haven't heard or read anything about it yet. Never invent names, times or numbers. Use plain text, no lists or markdown.

TODAY'S SCHEDULE
${schedule}
${clashNote}
Next up: ${nextAnswer("", k).a}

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
