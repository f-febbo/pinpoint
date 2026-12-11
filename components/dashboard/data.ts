import type { BrandFile } from "@/components/landing/brands";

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
    notes: ["Ortiz is blocked on the launch deck", "Sam is out Friday"],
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
    notes: ["Keep headcount flat, move $40k to tooling", "You’ll update the budget doc by Friday"],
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
  },
  {
    id: "boardprep",
    start: 17,
    end: 17.5,
    title: "Board Prep",
    place: "Zoom",
    detail: "Notes from today’s budget review",
    source: "zoom-icon",
    people: ["Priya Raman", "Jordan Miles"],
  },
];

export const NOW = 14 + 6 / 60; // 2:06 PM, Monday, November 16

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
  time: string;
  title: string;
  body: string;
  raw: { icon: BrandFile; from: string; subject?: string; body: string };
  go?: "today" | "ask" | "followups" | "recordings";
};

export const feed: Feed[] = [
  {
    id: "f1",
    time: "now",
    title: "Leave by 2:18",
    body: "Budget review moved to Hudson 204, a 12 min walk away.",
    raw: { icon: "microsoft-outlook", from: "Microsoft Outlook", subject: "Updated: Budget Review", body: "When: Mon 2:30 PM–3:15 PM (UTC-05:00). Where: Hudson 204" },
    go: "today",
  },
  {
    id: "f2",
    time: "4m ago",
    title: "Clash at 3:30",
    body: "Your 1:1 with Dana overlaps the dentist.",
    raw: { icon: "microsoft-outlook", from: "Reminder", subject: "1:1 with Dana", body: "3:30 PM, Microsoft Teams Meeting" },
    go: "today",
  },
  {
    id: "f3",
    time: "12m ago",
    title: "Dana Is Waiting on You",
    body: "She asked for your Q3 renewal answer two days ago.",
    raw: { icon: "google-gmail", from: "Dana Cole", subject: "Re: Re: Fwd: Q3 Renewal", body: "Hi all, just circling back on the thread below. Any update?" },
    go: "followups",
  },
  {
    id: "f4",
    time: "25m ago",
    title: "Send Sam the Deck",
    body: "He needs it before the 4:30 board call.",
    raw: { icon: "microsoft-teams", from: "Sam Okafor", body: "can u send the deck before the board call 🙏" },
    go: "followups",
  },
  {
    id: "f5",
    time: "40m ago",
    title: "Decision Saved",
    body: "Headcount stays flat and $40k moves to tooling.",
    raw: { icon: "slack-icon", from: "#finance", subject: "Priya Raman", body: "final Q1 numbers attached, pls review when u get a sec" },
    go: "recordings",
  },
  {
    id: "f6",
    time: "1h ago",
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
  done?: boolean;
};

export const followups: FollowUp[] = [
  { id: "u1", text: "Reply to Dana about the Q3 renewal", due: "Today", who: "you", source: "google-gmail", heard: "Email from Dana, Nov 14" },
  { id: "u2", text: "Send Sam the launch deck", due: "Before 4:30 PM", who: "you", source: "microsoft-teams", heard: "Teams message from Sam" },
  { id: "u3", text: "Update the Q1 budget doc", due: "Fri, Nov 20", who: "you", source: "pinpoint", heard: "Heard in Design Review, 1:12 PM" },
  { id: "u4", text: "Chase Northwind about invoice #2291", due: "This week", who: "you", source: "google-gmail", heard: "Invoice email, 9 days overdue" },
  { id: "u5", text: "Legal returns the contract redlines", due: "Wed, Nov 18", who: "them", source: "microsoft-outlook", heard: "Requested Nov 10" },
  { id: "u6", text: "Marisol sends revised Halden pricing", due: "No date", who: "them", source: "pinpoint", heard: "Heard on your call, Oct 30" },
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
    people: ["Priya Raman", "Sam Okafor", "Ortiz Vega"],
    summary: "Agreed to keep headcount flat in Q1 and move $40k from events into tooling. You’ll update the budget doc by Friday.",
    lines: [
      { who: "Sam Okafor", at: "1:09", text: "We’re over on events again this quarter." },
      { who: "Priya Raman", at: "1:12", text: "Let’s keep headcount flat and put the $40k from events into tooling.", tag: "Decision" },
      { who: "Jordan Miles", at: "1:13", text: "Works for me. I’ll update the budget doc by Friday.", tag: "Follow-Up" },
      { who: "Ortiz Vega", at: "1:31", text: "Can someone send me the launch deck before the board call?", tag: "Follow-Up" },
      { who: "Priya Raman", at: "1:46", text: "Budget review is moving to Hudson 204 at 2:30.", tag: "Date" },
    ],
  },
  {
    id: "r2",
    title: "Team Standup",
    when: "Today, 9:30 AM",
    length: "14 min",
    place: "Teams call",
    people: ["Priya Raman", "Sam Okafor", "Ortiz Vega"],
    summary: "Ortiz is blocked on the launch deck. Sam is out Friday.",
    lines: [
      { who: "Ortiz Vega", at: "9:32", text: "I’m still blocked until I get the final deck." },
      { who: "Sam Okafor", at: "9:36", text: "Heads up, I’m out Friday.", tag: "Date" },
      { who: "Priya Raman", at: "9:40", text: "Jordan, can you get Ortiz the deck today?", tag: "Follow-Up" },
    ],
  },
  {
    id: "r3",
    title: "Call with Marisol",
    when: "Oct 30, 10:00 AM",
    length: "38 min",
    place: "Phone",
    people: ["Marisol Diaz"],
    summary: "Hold the current Halden rate through March in exchange for a two-year renewal. Marisol owes revised pricing.",
    lines: [
      { who: "Marisol Diaz", at: "10:12", text: "We can hold the rate through March if Halden signs for two years.", tag: "Decision" },
      { who: "Marisol Diaz", at: "10:31", text: "I’ll send over revised pricing this week.", tag: "Follow-Up" },
    ],
  },
];

/* ---------- ask ---------- */

export type Answer = { keys: string[]; q: string; a: string; sources: { icon: Source; label: string }[] };

export const answers: Answer[] = [
  {
    keys: ["budget", "q1", "priya", "40k", "headcount", "tooling"],
    q: "What did Priya say about the Q1 budget?",
    a: "In today’s design review, Priya said to keep headcount flat and move $40k from events into tooling. Sam agreed, and you said you’d update the budget doc by Friday.",
    sources: [
      { icon: "pinpoint", label: "Heard in Design Review, 1:12 PM" },
      { icon: "slack-icon", label: "#finance, Oct 14" },
      { icon: "google-drive", label: "Q1 Budget, Draft 3" },
    ],
  },
  {
    keys: ["behind", "owe", "todo", "to do", "follow", "waiting", "need to"],
    q: "What am I behind on?",
    a: "Three things are waiting on you: Dana needs your Q3 renewal answer, Sam needs the launch deck before 4:30, and the Q1 budget doc is due Friday.",
    sources: [
      { icon: "google-gmail", label: "Email from Dana, Nov 14" },
      { icon: "microsoft-teams", label: "Message from Sam, today" },
      { icon: "pinpoint", label: "Heard in Design Review" },
    ],
  },
  {
    keys: ["halden", "marisol", "pricing", "price", "rate"],
    q: "What did we decide about Halden pricing?",
    a: "On your Oct 30 call, Marisol agreed to hold the current rate through March if Halden signs a two-year renewal. She still owes you the revised pricing.",
    sources: [{ icon: "pinpoint", label: "Heard on call with Marisol, Oct 30" }],
  },
  {
    keys: ["where", "next", "schedule", "today", "afternoon", "meeting", "leave", "when"],
    q: "Where do I need to be next?",
    a: "Budget Review at 2:30 in Hudson 204. It’s a 12 minute walk, so leave by 2:18. After that you have your 1:1 with Dana at 3:30, which overlaps the dentist.",
    sources: [
      { icon: "google-calendar", label: "Budget Review, 2:30 PM" },
      { icon: "google-maps", label: "12 min walk to Hudson 204" },
    ],
  },
  {
    keys: ["dana", "renewal", "q3"],
    q: "What does Dana need from me?",
    a: "Dana is waiting on your answer about the Q3 renewal. She first asked two days ago and followed up this morning. You also have a 1:1 with her at 3:30.",
    sources: [
      { icon: "google-gmail", label: "Re: Q3 Renewal, Nov 14" },
      { icon: "microsoft-teams", label: "1:1 with Dana, 3:30 PM" },
    ],
  },
  {
    keys: ["deck", "sam", "ortiz", "launch", "board"],
    q: "Who needs the launch deck?",
    a: "Both Sam and Ortiz asked for it. Sam needs it before the 4:30 board call, and Ortiz said in standup that he’s blocked without it.",
    sources: [
      { icon: "microsoft-teams", label: "Message from Sam, today" },
      { icon: "pinpoint", label: "Heard in Team Standup, 9:32 AM" },
    ],
  },
];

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

export const people: Record<string, string> = {
  "Priya Raman": "PR",
  "Sam Okafor": "SO",
  "Ortiz Vega": "OV",
  "Dana Cole": "DC",
  "Jordan Miles": "JM",
  "Marisol Diaz": "MD",
};
