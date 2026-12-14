/**
 * The app always opens on today's real date. The sample week hangs off it in
 * business days, so "Tuesday" in the story is simply the next working day.
 * (Names below follow the story as written, which starts on a Monday.)
 */
const real = new Date();
const start = new Date(real.getFullYear(), real.getMonth(), real.getDate());

const cal = (n: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + n);
const biz = (n: number) => {
  let d = start;
  const step = n < 0 ? -1 : 1;
  for (let left = Math.abs(n); left > 0; ) {
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + step);
    if (d.getDay() % 6 !== 0) left--;
  }
  return d;
};
const f = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-US", o);
const day = (date: Date) => ({
  date,
  long: f(date, { weekday: "long" }), // Tuesday
  short: f(date, { weekday: "short" }), // Tue
  md: f(date, { month: "short", day: "numeric" }), // Nov 17
  full: f(date, { weekday: "short", month: "short", day: "numeric" }), // Tue, Nov 17
  title: f(date, { weekday: "long", month: "short", day: "numeric" }), // Tuesday, Nov 17
});

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const D = {
  today: {
    ...day(start),
    prompt: f(start, { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
    num: String(start.getDate()),
    iso: iso(start),
  },
  tue: day(biz(1)), // where Dana's 1:1 can move
  wed: day(biz(2)),
  thu: day(biz(3)),
  fri: day(biz(4)),
  lastThu: day(biz(-2)),
  ago2: day(cal(-2)), // Dana's email
  ago6: day(cal(-6)), // legal was asked
  call: day(cal(-17)), // the call with Marisol
  ago33: day(cal(-33)),
};

/** A due date as the app writes it: Today, Tomorrow, or "Fri, Nov 20". */
export const dueLabel = (d: Date) => {
  const diff = Math.round((d.getTime() - start.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return f(d, { weekday: "short", month: "short", day: "numeric" });
};
export const plusDays = cal;
/** The coming Friday (a week out if today is already Friday or the weekend). */
export const comingFriday = () => {
  const gap = (5 - start.getDay() + 7) % 7;
  return cal(gap === 0 || start.getDay() === 6 ? gap + 7 : gap);
};

/** Finds a day someone said out loud ("tomorrow", "by Friday") and returns its due label. */
export function spokenDue(text: string): string | null {
  const t = text.toLowerCase();
  if (/\b(today|tonight|this (afternoon|evening|morning))\b/.test(t)) return "Today";
  if (/\btomorrow\b/.test(t)) return "Tomorrow";
  const names = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const i = names.findIndex((n) => new RegExp(`\\b${n}\\b`).test(t));
  if (i < 0) return /\bnext week\b/.test(t) ? dueLabel(cal(7)) : null;
  const gap = (i - start.getDay() + 7) % 7 || 7;
  return dueLabel(cal(gap));
}
