"use client";
import { useSyncExternalStore } from "react";

// A tiny shared switch for the holiday surprise (nav button, hero canvas, logo).
let on = false;
const subs = new Set<() => void>();

export const festive = {
  get: () => on,
  toggle: () => {
    on = !on;
    subs.forEach((f) => f());
  },
  subscribe: (f: () => void) => {
    subs.add(f);
    return () => subs.delete(f);
  },
};

export function useFestive() {
  return useSyncExternalStore(festive.subscribe, festive.get, () => false);
}
