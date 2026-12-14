"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { NOW, followups as seedFollowups, recordings as seedRecordings, type Answer, type FollowUp, type Recording, type Source } from "./data";
import { D } from "./dates";

export type Turn = { id: number; q: string; a: Answer | null; shown: number; searching: boolean; by?: "model" | "search"; live?: boolean };

export type View = "today" | "ask" | "followups" | "recordings" | "settings";

type State = {
  followups: FollowUp[];
  recordings: Recording[];
  clash: "open" | "moved" | "kept";
  routing: boolean;
  listening: boolean;
  model: string;
  rules: Record<string, boolean>;
  apps: Record<string, boolean>;
};

const initial: State = {
  followups: seedFollowups,
  recordings: seedRecordings,
  clash: "open",
  routing: false,
  listening: true,
  model: "phone",
  rules: { delete: true, charging: true, medical: true, icloud: false },
  apps: {
    "microsoft-outlook": true,
    "google-calendar": true,
    "google-gmail": true,
    "microsoft-teams": true,
    "slack-icon": true,
    "zoom-icon": true,
    "google-meet": false,
    "notion-icon": true,
    "google-drive": true,
  },
};

export type Toast = { id: number; title: string; body: string; icon?: Source; undo?: () => void; action?: { label: string; run: () => void } };

type Ctx = State & {
  view: View;
  go: (v: View) => void;
  set: (patch: Partial<State> | ((s: State) => Partial<State>)) => void;
  toast: (t: Omit<Toast, "id">) => void;
  toasts: Toast[];
  dismiss: (id: number) => void;
  turns: Turn[];
  setTurns: React.Dispatch<React.SetStateAction<Turn[]>>;
  reset: () => void;
  /** the time of day, in hours; it starts at 2:06 PM and runs in real time */
  now: number;
  /** whether the "leave by" alert has come in yet (it lands a little after you open the app) */
  arrived: boolean;
  setArrived: (v: boolean) => void;
  /** the person whose page is open */
  person: string | null;
  setPerson: (name: string | null) => void;
  /** the moment in a recording to jump to */
  focus: { rec: string; line: number } | null;
  setFocus: (f: { rec: string; line: number } | null) => void;
  openRecording: (rec: string, at?: string) => void;
  /** the ask-anything box that opens over any page */
  palette: boolean;
  setPalette: (v: boolean) => void;
};

const AppCtx = createContext<Ctx | null>(null);
const KEY = "pinpoint-app-v2";

/** Yesterday's progress doesn't carry over: the sample day restarts with the date. */
function restore(): State {
  try {
    localStorage.removeItem("pinpoint-app-v1");
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved?.day === D.today.iso) return { ...initial, ...saved.state };
  } catch {}
  return initial;
}

const VIEWS = ["today", "ask", "followups", "recordings", "settings"];

/** Client only: it reads storage, the address bar and the clock as it starts. */
export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(restore);
  const [view, setView] = useState<View>(() => {
    const hash = window.location.hash.slice(1);
    return VIEWS.includes(hash) ? (hash as View) : "today";
  });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]); // the Ask conversation survives switching tabs
  const [mins, setMins] = useState(0);
  const [arrived, setArrived] = useState(false);
  const [person, setPerson] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ rec: string; line: number } | null>(null);
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ day: D.today.iso, state }));
    } catch {}
  }, [state]);

  // the clock: one minute per minute (add ?speed=30 to the address to rehearse faster)
  useEffect(() => {
    const speed = Math.max(1, Number(new URLSearchParams(window.location.search).get("speed")) || 1);
    const t0 = Date.now();
    const id = setInterval(() => setMins(Math.floor(((Date.now() - t0) * speed) / 60000)), 1000);
    return () => clearInterval(id);
  }, []);
  const now = Math.min(23.98, NOW + mins / 60);

  const set = useCallback((patch: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);

  const go = useCallback((v: View) => {
    setView(v);
    history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${v}`);
    window.scrollTo({ top: 0 });
  }, []);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = Date.now() + Math.random();
      setToasts((list) => [...list.slice(-2), { ...t, id }]);
      setTimeout(() => dismiss(id), t.action ? 9000 : t.undo ? 6000 : 4200);
    },
    [dismiss],
  );

  const reset = useCallback(() => {
    setState(initial);
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }, []);

  const recordings = state.recordings;
  const openRecording = useCallback(
    (rec: string, at?: string) => {
      const r = recordings.find((x) => x.id === rec);
      if (!r) return;
      setFocus({ rec, line: at ? r.lines.findIndex((l) => l.at === at) : -1 });
      setPerson(null);
      setPalette(false);
      go("recordings");
    },
    [recordings, go],
  );

  const value = useMemo(
    () => ({ ...state, view, go, set, toast, toasts, dismiss, reset, turns, setTurns, now, arrived, setArrived, person, setPerson, focus, setFocus, openRecording, palette, setPalette }),
    [state, view, go, set, toast, toasts, dismiss, reset, turns, now, arrived, person, focus, openRecording, palette],
  );
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
