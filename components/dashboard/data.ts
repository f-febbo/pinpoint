import type { BrandFile } from "@/components/landing/brands";
import { D } from "./dates";

export type Source = BrandFile | "personal" | "pinpoint";

export type CalEvent = {
  id: string;
  start: number; // hours, 24h
  end: number;
  title: string;
  place: string;
  detail: string;
  source: Source;
  people: string[];
  notes?: string[];
  walk?: number; // minutes on foot from where you are
  medical?: boolean; // the pin pauses here when that rule is on
};

export const today: CalEvent[] = [
  {
    id: "standup",
    start: 9.5,
    end: 9.75,
    title: "Team Standup",
    place: "Teams call",
    detail: "Daily check-in",
    source: "microsoft-teams",
    people: ["Priya Raman", "Sam Okafor", "Ortiz Vega"],
    notes: ["Ortiz is blocked on the launch deck", `Sam is out ${D.fri.long}`],
  },
  {
    id: "lunch",
    start: 12,
    end: 13,
    title: "Lunch with Sam",
    place: "Corner Café, 5th Ave",
    detail: "Table for two by the window",
    source: "google-calendar",
    people: ["Sam Okafor"],
  },
  {
    id: "design",
    start: 13,
    end: 14,
    title: "Design Review",
    place: "Studio 3, 2nd floor",
    detail: "Onboarding flow, v4 in Figma",
    source: "microsoft-outlook",
    people: ["Priya Raman", "Sam Okafor", "Ortiz Vega"],
    notes: ["Keep headcount flat, move $40k to tooling", `You’ll update the budget doc by ${D.fri.long}`],
  },
  {
    id: "budget",
    start: 14.5,
    end: 15.25,
    title: "Budget Review",
    place: "Hudson 204",
    detail: "Bring the Q1 budget doc",
    source: "google-calendar",
    people: ["Priya Raman", "Sam Okafor"],
    walk: 12,
    notes: ["Moved from Studio 3 this morning", "Priya wants the tooling line itemized"],
  },
  {
    id: "dana",
    start: 15.5,
    end: 16.25,
    title: "1:1 with Dana",
    place: "Teams call",
    detail: "Q3 renewal and roadmap",
    source: "microsoft-teams",
    people: ["Dana Cole"],
    notes: ["She’s waiting on your renewal answer"],
  },
  {
    id: "dentist",
    start: 15.75,
    end: 16.75,
    title: "Dentist",
    place: "Dr. Lee, 210 Main St",
    detail: "Cleaning, arrive 10 min early",
    source: "personal",
    people: [],
    medical: true,
  },
  {
    id: "boardprep",
    start: 17,
    end: 17.5,
    title: "Board Prep",
    place: "Zoom",
    detail: "Notes from today’s budget review",
    source: "zoom-icon",
    people: ["Priya Raman", "Frankie Miles"],
  },
];

/** The next working day, where Dana's 1:1 lands if you move it. */
export const tomorrow: CalEvent[] = [
  { id: "t-standup", start: 9.5, end: 9.75, title: "Team Standup", place: "Teams call", detail: "Daily check-in", source: "microsoft-teams", people: ["Priya Raman", "Sam Okafor", "Ortiz Vega"] },
  { id: "t-halden", start: 11, end: 11.5, title: "Halden Check-In", place: "Zoom", detail: "Revised pricing and term length", source: "zoom-icon", people: ["Marisol Diaz"] },
  { id: "t-launch", start: 14, end: 14.75, title: "Launch Plan Sync", place: "Studio 3, 2nd floor", detail: "Timeline and owners", source: "google-calendar", people: ["Ortiz Vega", "Sam Okafor"] },
];

/** The app opens on an afternoon in progress, and the clock runs from here. */
export const NOW = 14 + 6 / 60; // 2:06 PM

export const fmt = (h: number) => {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  const h12 = ((hh + 11) % 12) + 1;
  return `${h12}:${String(mm).padStart(2, "0")} ${hh >= 12 ? "PM" : "AM"}`;
};
export const span = (e: { start: number; end: number }) => `${fmt(e.start).replace(/ (AM|PM)$/, "")} – ${fmt(e.end)}`;

/* ---------- notifications: what the app sent vs what Pinpoint sends ---------- */

export type Feed = {
  id: string;
  ago: number; // minutes before the app opened
  title: string;
  body: string;
  raw: { icon: BrandFile; from: string; subject?: string; body: string };
  go?: "today" | "ask" | "followups" | "recordings";
  /** what takes it out of the inbox: starting the route, settling the clash, or finishing a follow-up */
  clears?: "route" | "clash" | string;
};

export const feed: Feed[] = [
  {
    id: "f1",
    ago: 0,
    clears: "route",
    title: "Leave by 2:18",
    body: "Budget review moved to Hudson 204, a 12 min walk away.",
    raw: { icon: "microsoft-outlook", from: "Microsoft Outlook", subject: "Updated: Budget Review", body: `When: ${D.today.short} 2:30 PM–3:15 PM (UTC-05:00). Where: Hudson 204` },
    go: "today",
  },
  {
    id: "f2",
    ago: 4,
    clears: "clash",
    title: "Clash at 3:30",
    body: "Your 1:1 with Dana overlaps the dentist.",
    raw: { icon: "microsoft-outlook", from: "Reminder", subject: "1:1 with Dana", body: "3:30 PM, Microsoft Teams Meeting" },
    go: "today",
  },
  {
    id: "f3",
    ago: 12,
    clears: "u1",
    title: "Dana Is Waiting on You",
    body: "She asked for your Q3 renewal answer two days ago.",
    raw: { icon: "google-gmail", from: "Dana Cole", subject: "Re: Re: Fwd: Q3 Renewal", body: "Hi all, just circling back on the thread below. Any update?" },
    go: "followups",
  },
  {
    id: "f4",
    ago: 25,
    clears: "u2",
    title: "Send Sam the Deck",
    body: "He needs it before the 4:30 board call.",
    raw: { icon: "microsoft-teams", from: "Sam Okafor", body: "can u send the deck before the board call 🙏" },
    go: "followups",
  },
  {
    id: "f5",
    ago: 40,
    title: "Decision Saved",
    body: "Headcount stays flat and $40k moves to tooling.",
    raw: { icon: "slack-icon", from: "#finance", subject: "Priya Raman", body: "final Q1 numbers attached, pls review when u get a sec" },
    go: "recordings",
  },
  {
    id: "f6",
    ago: 60,
    clears: "u4",
    title: "One Email Matters",
    body: "Northwind’s invoice #2291 is 9 days overdue.",
    raw: { icon: "google-gmail", from: "Gmail", subject: "4 new messages", body: "Northwind Print, LinkedIn, Dana Cole, and 1 more" },
    go: "followups",
  },
];

/* ---------- follow-ups ---------- */

export type FollowUp = {
  id: string;
  text: string;
  due: string;
  who: "you" | "them";
  source: Source;
  heard?: string; // where Pinpoint picked it up
  person?: string; // who it's with
  rec?: [string, string]; // the recording and moment it was heard
  done?: boolean;
};

export const followups: FollowUp[] = [
  { id: "u1", text: "Reply to Dana about the Q3 renewal", due: "Today", who: "you", source: "google-gmail", heard: `Email from Dana, ${D.ago2.md}`, person: "Dana Cole" },
  { id: "u2", text: "Send Sam the launch deck", due: "Before 4:30 PM", who: "you", source: "microsoft-teams", heard: "Teams message from Sam", person: "Sam Okafor" },
  { id: "u3", text: "Update the Q1 budget doc", due: D.fri.full, who: "you", source: "pinpoint", heard: "Heard in Design Review, 1:13 PM", person: "Priya Raman", rec: ["r1", "1:13"] },
  { id: "u4", text: "Chase Northwind about invoice #2291", due: "This week", who: "you", source: "google-gmail", heard: "Invoice email, 9 days overdue" },
  { id: "u5", text: "Legal returns the contract redlines", due: D.wed.full, who: "them", source: "microsoft-outlook", heard: `Requested ${D.ago6.md}` },
  { id: "u6", text: "Marisol sends revised Halden pricing", due: "No date", who: "them", source: "pinpoint", heard: `Heard on your call, ${D.call.md}`, person: "Marisol Diaz", rec: ["r3", "10:31"] },
];

/* ---------- recordings ---------- */

export type Line = { who: string; at: string; text: string; tag?: "Decision" | "Follow-Up" | "Date" };
export type Recording = {
  id: string;
  title: string;
  when: string;
  length: string;
  place: string;
  people: string[];
  summary: string;
  lines: Line[];
};

export const recordings: Recording[] = [
  {
    id: "r1",
    title: "Design Review",
    when: "Today, 1:00 PM",
    length: "52 min",
    place: "Studio 3",
    people: ["Priya Raman", "Sam Okafor", "Ortiz Vega", "Frankie Miles"],
    summary:
      `Onboarding v4 is approved with two copy changes. On the budget, headcount stays flat in Q1 and $40k moves from events into tooling. You’ll update the budget doc by ${D.fri.long}, and Ortiz needs the launch deck before the board call.`,
    lines: [
      { who: "Priya Raman", at: "1:02", text: "Okay, let’s start with onboarding. Sam, walk us through v4?" },
      { who: "Sam Okafor", at: "1:03", text: "Sure. We cut the setup from six screens to three, and the pin pairs before you even make an account now." },
      { who: "Ortiz Vega", at: "1:05", text: "I like it. The permissions screen still reads a little scary though. “Always listening” is a lot." },
      { who: "Frankie Miles", at: "1:06", text: "Agreed. What if it says “Listens for what matters, deletes the rest in 24 hours”? That’s what actually happens." },
      { who: "Priya Raman", at: "1:07", text: "Do that. And swap the stock photo on screen two for the product shot. Then v4 is good to ship.", tag: "Decision" },
      { who: "Sam Okafor", at: "1:09", text: "Okay, budget. We’re over on events again this quarter, about forty thousand." },
      { who: "Ortiz Vega", at: "1:10", text: "Most of that was the conference booth. I don’t think we need it next year." },
      { who: "Priya Raman", at: "1:12", text: "Let’s keep headcount flat and put the $40k from events into tooling.", tag: "Decision" },
      { who: "Sam Okafor", at: "1:12", text: "That covers the design license and the test devices. I’m in." },
      { who: "Frankie Miles", at: "1:13", text: `Works for me. I’ll update the budget doc by ${D.fri.long}.`, tag: "Follow-Up" },
      { who: "Priya Raman", at: "1:14", text: "Itemize the tooling line, please. Finance will ask." },
      { who: "Ortiz Vega", at: "1:22", text: "Last thing from me, the board call is at 4:30." },
      { who: "Ortiz Vega", at: "1:31", text: "Can someone send me the launch deck before then? I’m still on the old version.", tag: "Follow-Up" },
      { who: "Frankie Miles", at: "1:32", text: "I’ll get it to you this afternoon." },
      { who: "Priya Raman", at: "1:46", text: "Heads up, budget review is moving to Hudson 204 at 2:30. Studio 3 is booked.", tag: "Date" },
      { who: "Sam Okafor", at: "1:47", text: "Got it. I’ll bring the numbers." },
    ],
  },
  {
    id: "r2",
    title: "Team Standup",
    when: "Today, 9:30 AM",
    length: "14 min",
    place: "Teams call",
    people: ["Priya Raman", "Sam Okafor", "Ortiz Vega", "Frankie Miles"],
    summary: `Ortiz is blocked on the launch deck. Sam is out ${D.fri.long}. Pairing bug is fixed and ships tonight.`,
    lines: [
      { who: "Priya Raman", at: "9:30", text: "Morning. Quick round, blockers first." },
      { who: "Ortiz Vega", at: "9:31", text: "I’m still blocked until I get the final deck. I can’t prep the board notes without it." },
      { who: "Priya Raman", at: "9:32", text: "Frankie, can you get Ortiz the deck today?", tag: "Follow-Up" },
      { who: "Frankie Miles", at: "9:32", text: "Yep, after design review." },
      { who: "Sam Okafor", at: "9:34", text: `The pairing bug from ${D.lastThu.long} is fixed. It ships in tonight’s build.`, tag: "Decision" },
      { who: "Sam Okafor", at: "9:36", text: `Heads up, I’m out ${D.fri.long}.`, tag: "Date" },
      { who: "Priya Raman", at: "9:37", text: "Noted. Can you hand off the release checklist to Ortiz before then?" },
      { who: "Sam Okafor", at: "9:37", text: `Will do. I’ll send it ${D.thu.long}.` },
      { who: "Frankie Miles", at: "9:39", text: "One more from me. Dana’s still waiting on the Q3 renewal, I’ll answer her today." },
      { who: "Priya Raman", at: "9:40", text: "Great. That’s it, thanks all." },
    ],
  },
  {
    id: "r3",
    title: "Call with Marisol",
    when: `${D.call.md}, 10:00 AM`,
    length: "38 min",
    place: "Phone",
    people: ["Marisol Diaz", "Frankie Miles"],
    summary: "Hold the current Halden rate through March in exchange for a two-year renewal. Marisol owes revised pricing, and legal needs the new term length.",
    lines: [
      { who: "Marisol Diaz", at: "10:01", text: "Thanks for making time. Halden’s renewal is up in January, and they’re pushing back on the increase." },
      { who: "Frankie Miles", at: "10:03", text: "How far apart are we?" },
      { who: "Marisol Diaz", at: "10:04", text: "About eight percent. They’d stay at the current rate if we gave them a longer term." },
      { who: "Frankie Miles", at: "10:07", text: "What length are they thinking?" },
      { who: "Marisol Diaz", at: "10:08", text: "Two years. Honestly that works for us, it locks in the account." },
      { who: "Marisol Diaz", at: "10:12", text: "So, we can hold the rate through March if Halden signs for two years.", tag: "Decision" },
      { who: "Frankie Miles", at: "10:13", text: "I’m fine with that. Legal will need the new term length for the redlines." },
      { who: "Marisol Diaz", at: "10:20", text: "I’ll loop them in. Can we check back on this in a couple of weeks?", tag: "Date" },
      { who: "Frankie Miles", at: "10:21", text: "Sure, put something on my calendar." },
      { who: "Marisol Diaz", at: "10:31", text: "I’ll send over revised pricing this week.", tag: "Follow-Up" },
      { who: "Frankie Miles", at: "10:32", text: "Perfect. Thanks, Marisol." },
    ],
  },
];

/* ---------- ask ---------- */

export type AnswerSource = { icon: Source; label: string; rec?: [string, string]; view?: "today" | "followups" };
export type Answer = { keys: string[]; q: string; a: string; sources: AnswerSource[]; action?: "clash" | "route"; live?: "next" | "behind" | "dana" | "clash" };

export const answers: Answer[] = [
  {
    keys: ["budget", "q1", "priya", "40k", "headcount", "tooling"],
    q: "What did Priya say about the Q1 budget?",
    a: `In today’s design review, Priya said to keep headcount flat and move $40k from events into tooling. Sam agreed, and you said you’d update the budget doc by ${D.fri.long}.`,
    sources: [
      { icon: "pinpoint", label: "Heard in Design Review, 1:12 PM", rec: ["r1", "1:12"] },
      { icon: "slack-icon", label: `#finance, ${D.ago33.md}` },
      { icon: "google-drive", label: "Q1 Budget, Draft 3" },
    ],
  },
  {
    keys: ["behind", "owe", "todo", "to do", "follow", "waiting", "need to"],
    q: "What am I behind on?",
    live: "behind",
    a: `Three things are waiting on you: Dana needs your Q3 renewal answer, Sam needs the launch deck before 4:30, and the Q1 budget doc is due ${D.fri.long}.`,
    sources: [
      { icon: "google-gmail", label: `Email from Dana, ${D.ago2.md}`, view: "followups" },
      { icon: "microsoft-teams", label: "Message from Sam, today", view: "followups" },
      { icon: "pinpoint", label: "Heard in Design Review", rec: ["r1", "1:13"] },
    ],
  },
  {
    keys: ["halden", "marisol", "pricing", "price", "rate"],
    q: "What did we decide about Halden pricing?",
    a: `On your ${D.call.md} call, Marisol agreed to hold the current rate through March if Halden signs a two-year renewal. She still owes you the revised pricing.`,
    sources: [{ icon: "pinpoint", label: `Heard on call with Marisol, ${D.call.md}`, rec: ["r3", "10:12"] }],
  },
  {
    keys: ["where do i", "next", "schedule", "afternoon", "leave by", "need to be"],
    q: "Where do I need to be next?",
    live: "next",
    a: "Budget Review at 2:30 in Hudson 204. It’s a 12 minute walk, so leave by 2:18. After that you have your 1:1 with Dana at 3:30, which overlaps the dentist.",
    sources: [
      { icon: "google-calendar", label: "Budget Review, 2:30 PM", view: "today" },
      { icon: "google-maps", label: "12 min walk to Hudson 204" },
    ],
  },
  {
    keys: ["dana", "renewal", "q3"],
    q: "What does Dana need from me?",
    live: "dana",
    a: "Dana is waiting on your answer about the Q3 renewal. She first asked two days ago and followed up this morning. You also have a 1:1 with her at 3:30.",
    sources: [
      { icon: "google-gmail", label: `Re: Q3 Renewal, ${D.ago2.md}`, view: "followups" },
      { icon: "microsoft-teams", label: "1:1 with Dana, 3:30 PM", view: "today" },
    ],
  },
  {
    keys: ["deck", "sam", "ortiz", "launch", "board"],
    q: "Who needs the launch deck?",
    a: "Both Sam and Ortiz asked for it. Sam needs it before the 4:30 board call, and Ortiz said in standup that he’s blocked without it.",
    sources: [
      { icon: "microsoft-teams", label: "Message from Sam, today", view: "followups" },
      { icon: "pinpoint", label: "Heard in Team Standup, 9:32 AM", rec: ["r2", "9:32"] },
    ],
  },
];

answers.push({
  keys: ["clash", "conflict", "overlap", "double book", "double-book", "collide", "dentist"],
  q: "Do I have any conflicts today?",
  live: "clash",
  a: "",
  sources: [
    { icon: "microsoft-teams", label: "1:1 with Dana, 3:30 PM", view: "today" },
    { icon: "personal", label: "Dentist, 3:45 PM", view: "today" },
  ],
});

export const suggestions = [answers[0].q, answers[1].q, answers[3].q, answers[2].q];

/* ---------- settings ---------- */

export const models = [
  { id: "phone", name: "On This iPhone", note: "Nothing leaves your phone" },
  { id: "claude", name: "Claude", file: "claude" as BrandFile },
  { id: "chatgpt", name: "ChatGPT", file: "openai" as BrandFile },
  { id: "gemini", name: "Gemini", file: "gemini" as BrandFile },
  { id: "muse", name: "Muse", file: "muse" as BrandFile },
];

export const rules = [
  { id: "delete", label: "Delete raw audio after 24 hours" },
  { id: "charging", label: "Process recordings only while charging" },
  { id: "medical", label: "Pause at medical offices" },
  { id: "icloud", label: "Back up notes to iCloud" },
];

export const roles: Record<string, string> = {
  "Priya Raman": "your head of product",
  "Sam Okafor": "your finance lead",
  "Ortiz Vega": "your design lead",
  "Dana Cole": "your contact at Halden, handling the Q3 renewal",
  "Marisol Diaz": "your account lead for Halden",
};

export const avatars: Record<string, string> = {
  "Priya Raman": "priya",
  "Sam Okafor": "sam",
  "Ortiz Vega": "ortiz",
  "Dana Cole": "dana",
  "Frankie Miles": "frankie",
  "Marisol Diaz": "marisol",
};

export const people: Record<string, string> = {
  "Priya Raman": "PR",
  "Sam Okafor": "SO",
  "Ortiz Vega": "OV",
  "Dana Cole": "DC",
  "Frankie Miles": "FM",
  "Marisol Diaz": "MD",
};
