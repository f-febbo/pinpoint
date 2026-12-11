"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { followups as seedFollowups, recordings as seedRecordings, type Answer, type FollowUp, type Recording } from "./data";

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

type Toast = { id: number; title: string; body: string; icon?: string };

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
};

const AppCtx = createContext<Ctx | null>(null);
const KEY = "pinpoint-app-v1";

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<View>("today");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]); // the Ask conversation survives switching tabs

  // restore this viewer's progress (if storage is available)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setState({ ...initial, ...JSON.parse(raw) });
    } catch {}
    const hash = window.location.hash.slice(1) as View;
    if (["today", "ask", "followups", "recordings", "settings"].includes(hash)) setView(hash);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state, loaded]);

  const set = useCallback((patch: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);

  const go = useCallback((v: View) => {
    setView(v);
    history.replaceState(null, "", `#${v}`);
    window.scrollTo({ top: 0 });
  }, []);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = Date.now() + Math.random();
      setToasts((list) => [...list.slice(-2), { ...t, id }]);
      setTimeout(() => dismiss(id), 4200);
    },
    [dismiss],
  );

  const reset = useCallback(() => {
    setState(initial);
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }, []);

  const value = useMemo(
    () => ({ ...state, view, go, set, toast, toasts, dismiss, reset, turns, setTurns }),
    [state, view, go, set, toast, toasts, dismiss, reset, turns],
  );
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
