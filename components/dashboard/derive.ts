import { feed, fmt, today, tomorrow, type CalEvent, type Feed, type FollowUp } from "./data";

type Clash = "open" | "moved" | "kept";

/** Today's events as they stand: Dana's 1:1 leaves the day once it's moved. */
export const agenda = (clash: Clash) => today.filter((e) => !(clash === "moved" && e.id === "dana"));

/** The next working day, with Dana's 1:1 in it once it's moved there. */
export const nextDay = (clash: Clash): CalEvent[] => {
  const dana = today.find((e) => e.id === "dana")!;
  return clash === "moved" ? [...tomorrow, { ...dana, id: "t-dana", notes: ["Moved from today so the dentist is clear"] }].sort((a, b) => a.start - b.start) : tomorrow;
};

/** What's happening now, and what comes after it. */
export const upNext = (now: number, clash: Clash) => {
  const list = agenda(clash);
  return { cur: list.find((e) => e.start <= now && now < e.end), next: list.find((e) => e.start > now) };
};

export const leaveAt = (e: CalEvent) => e.start - (e.walk ?? 0) / 60;
export const clock = (h: number) => fmt(h).replace(/ (AM|PM)$/, "");

/** "24 min", "1h 5m" */
export const dur = (hours: number) => {
  const m = Math.max(0, Math.round(hours * 60));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`;
};

/** "now", "4m ago", "1h ago" */
export const ago = (mins: number) => (mins < 1 ? "now" : mins < 60 ? `${Math.round(mins)}m ago` : `${Math.floor(mins / 60)}h ago`);

/** The appointment the pin goes quiet for, if that rule is on and it's underway. */
export const quietFor = (now: number, rules: Record<string, boolean>) => (rules.medical ? today.find((e) => e.medical && e.start <= now && now < e.end) : undefined);

/** The inbox: what came in, minus whatever you've already dealt with. */
export function inbox(s: { arrived: boolean; routing: boolean; clash: Clash; followups: FollowUp[]; now: number }): Feed[] {
  const budget = today.find((e) => e.id === "budget")!;
  return feed.filter((f) => {
    if (f.id === "f1" && !s.arrived) return false;
    if (!f.clears) return true;
    if (f.clears === "route") return !s.routing && s.now < budget.start;
    if (f.clears === "clash") return s.clash === "open" && s.now < today.find((e) => e.id === "dana")!.start;
    const fu = s.followups.find((x) => x.id === f.clears);
    return !!fu && !fu.done;
  });
}

/** Whether a follow-up involves this person. */
export const involves = (f: FollowUp, name: string) => f.person === name || new RegExp(`\\b${name.split(" ")[0]}\\b`, "i").test(f.text);
