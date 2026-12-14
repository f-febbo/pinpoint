"use client";

import type { CalEvent, FollowUp } from "./data";
import { D } from "./dates";
import { useApp } from "./store";

/** The things you can do from more than one place, each with a way back. */
export function useActions() {
  const { set, toast } = useApp();

  const moveClash = () => {
    set({ clash: "moved" });
    toast({ icon: "microsoft-teams", title: "Dana Accepted", body: `Your 1:1 is now ${D.tue.long} at 3:30, so the dentist is clear.`, undo: () => set({ clash: "open" }) });
  };
  const keepClash = () => {
    set({ clash: "kept" });
    toast({ title: "Kept Both", body: "I’ll remind you to wrap up with Dana at 3:40 so you make the dentist.", undo: () => set({ clash: "open" }) });
  };
  const startRoute = (e: CalEvent) => {
    set({ routing: true });
    toast({ icon: "google-maps", title: "Route Started", body: `Walking to ${e.place}. I’ll ping you if anything changes.`, undo: () => set({ routing: false }) });
  };
  const mark = (id: string, done: boolean) => set((s) => ({ followups: s.followups.map((x) => (x.id === id ? { ...x, done } : x)) }));
  const toggle = (f: FollowUp) => {
    mark(f.id, !f.done);
    if (!f.done) toast({ title: "Done", body: f.text, undo: () => mark(f.id, false) });
  };
  const addFollowup = (f: FollowUp, said: string) => {
    set((s) => ({ followups: [f, ...s.followups] }));
    toast({ title: "Follow-Up Added", body: said, undo: () => set((s) => ({ followups: s.followups.filter((x) => x.id !== f.id) })) });
  };

  return { moveClash, keepClash, startRoute, toggle, addFollowup };
}
